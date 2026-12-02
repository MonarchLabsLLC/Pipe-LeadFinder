import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { denyUnapprovedOwnerUsage, resolveWorkspaceScope } from "@/lib/scale-workspace/guest"
import { ensureUser } from "@/lib/ensure-user"
import { assertSearchConfigured } from "@/services/search-service"
import { influencerSearchSchema } from "@/lib/validators/search"
import { guardCredits } from "@/lib/credit-guard"
import { LeadSourceError } from "@/lib/lead-sources"
import { validateSearchTarget } from "@/lib/search-target"
import { enqueueSearchJob } from "@/services/search-job"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const scope = await resolveWorkspaceScope(session, {
    method: "POST",
    path: "/api/search/influencer",
  })
  if (!scope.ok) {
    return scope.response
  }
  const ownerUsageDenied = denyUnapprovedOwnerUsage(scope)
  if (ownerUsageDenied) return ownerUsageDenied
  await ensureUser(session)
  const blocked = await guardCredits(scope.tenantUserId, scope.tenantEmail)
  if (blocked) return blocked

  const parsed = influencerSearchSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 })
  const { listId, duplicatePolicy, ...searchParams } = parsed.data
  const invalidTarget = await validateSearchTarget(scope.tenantUserId, listId, "INFLUENCER")
  if (invalidTarget) return invalidTarget
  try {
    assertSearchConfigured("INFLUENCER", searchParams)
    const { search, job } = await enqueueSearchJob({
      userId: scope.tenantUserId,
      userEmail: scope.tenantEmail,
      searchType: "INFLUENCER",
      listId,
      searchParams,
      duplicatePolicy,
      idempotencyKey: req.headers.get("idempotency-key"),
    })
    return NextResponse.json({
      jobId: job.id,
      searchId: search.id,
      listId,
      status: "QUEUED",
      statusUrl: `/api/jobs/${job.id}`,
    }, { status: 202 })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to queue search" },
      { status: error instanceof LeadSourceError ? 400 : 500 }
    )
  }
}
