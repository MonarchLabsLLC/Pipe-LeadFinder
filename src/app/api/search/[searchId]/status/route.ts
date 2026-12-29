import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { resolveWorkspaceScope } from "@/lib/scale-workspace/guest"
import { prisma } from "@/lib/prisma"
import { reconcileQuietly } from "@/lib/jobs/reconcile"

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ searchId: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const scope = await resolveWorkspaceScope(session, {
    method: "GET",
    path: "/api/search/[searchId]/status",
  })
  if (!scope.ok) {
    return scope.response
  }

  const { searchId } = await params

  let search = await prisma.searchHistory.findUnique({
    where: { id: searchId },
  })

  if (search && search.userId === scope.tenantUserId && (search.status === "PENDING" || search.status === "RUNNING")) {
    const job = await prisma.jobRun.findUnique({ where: { searchId }, select: { id: true } })
    if (job) {
      const { closed } = await reconcileQuietly({ userId: scope.tenantUserId, jobRunIds: [job.id] })
      if (closed) search = await prisma.searchHistory.findUnique({ where: { id: searchId } })
    }
  }

  if (!search) {
    return NextResponse.json({ error: "Search not found" }, { status: 404 })
  }

  if (search.userId !== scope.tenantUserId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
  }

  return NextResponse.json({
    searchId: search.id,
    status: search.status,
    resultCount: search.resultCount,
  })
}
