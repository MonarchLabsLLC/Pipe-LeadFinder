import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { enqueueSearchJob } from "@/services/search-job"
import { LeadSourceError } from "@/lib/lead-sources"
import { guardCredits } from "@/lib/credit-guard"
import {
  companySearchSchema,
  domainSearchSchema,
  influencerSearchSchema,
  localSearchSchema,
  peopleSearchSchema,
} from "@/lib/validators/search"

const schemas = {
  PEOPLE: peopleSearchSchema,
  LOCAL: localSearchSchema,
  COMPANY: companySearchSchema,
  DOMAIN: domainSearchSchema,
  INFLUENCER: influencerSearchSchema,
} as const

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ searchId: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  // Re-running a search pays the provider again: same pre-check as a new search.
  const blocked = await guardCredits(session.user.id, session.user.email)
  if (blocked) return blocked

  const { searchId } = await params
  const prior = await prisma.searchHistory.findFirst({
    where: { id: searchId, userId: session.user.id },
    include: { list: { select: { id: true, status: true } } },
  })
  if (!prior?.list || prior.list.status !== "ACTIVE") {
    return NextResponse.json({ error: "Search history was not found" }, { status: 404 })
  }

  const parsed = schemas[prior.searchType].safeParse(prior.parameters)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "This saved search is no longer valid", details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { listId: _storedListId, duplicatePolicy, ...searchParams } = parsed.data
  void _storedListId
  let queued: Awaited<ReturnType<typeof enqueueSearchJob>>
  try {
    queued = await enqueueSearchJob({
      userId: session.user.id,
      userEmail: session.user.email,
      searchType: prior.searchType,
      listId: prior.list.id,
      searchParams,
      duplicatePolicy,
      idempotencyKey: request.headers.get("Idempotency-Key"),
    })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to queue search" },
      { status: error instanceof LeadSourceError ? 400 : 500 }
    )
  }

  return NextResponse.json(
    {
      jobId: queued.job.id,
      searchId: queued.search.id,
      listId: prior.list.id,
      status: "QUEUED",
      statusUrl: `/api/jobs/${queued.job.id}`,
    },
    { status: 202 }
  )
}
