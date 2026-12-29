import { Prisma } from "@/generated/prisma/client"
import type { JobKind, JobStatus } from "@/generated/prisma/enums"
import { prisma } from "@/lib/prisma"
import { JOB_BOSS_SCHEMA } from "@/lib/jobs/constants"

/**
 * A JobRun row is written by the worker that runs it. If that worker dies
 * before it can write (a crashed or stale process, a missing build chunk),
 * pg-boss records the job as failed but the row stays QUEUED or RUNNING and
 * the app shows "Queued" forever. This finds those rows and closes them, so
 * the customer sees that the run did not finish and can run it again.
 *
 * Only rows whose queue job is finished (failed or cancelled), or gone, are
 * touched: a job that pg-boss will still retry is left alone.
 */

export const NEVER_STARTED_CODE = "WORKER_NEVER_STARTED"
export const INTERRUPTED_CODE = "WORKER_INTERRUPTED"
export const NEVER_STARTED_MESSAGE =
  "This run stopped before it started, so nothing was charged. You can run it again."
export const INTERRUPTED_MESSAGE =
  "This run was interrupted before it finished. Check the list for any saved results before running it again."

/** A queue job missing for this long (retention cleanup, lost submission) is treated as finished. */
const MISSING_QUEUE_JOB_AFTER_MS = 24 * 60 * 60 * 1000

export interface StuckJobRun {
  id: string
  status: Extract<JobStatus, "QUEUED" | "RUNNING">
  kind: JobKind
  searchId: string | null
  agentId: string | null
  payload: Prisma.JsonValue | null
  queueState: string | null
}

export async function findStuckJobRuns(
  filter: { userId?: string; jobRunIds?: string[]; limit?: number } = {}
): Promise<StuckJobRun[]> {
  if (filter.jobRunIds && filter.jobRunIds.length === 0) return []
  const missingBefore = new Date(Date.now() - MISSING_QUEUE_JOB_AFTER_MS)
  const conditions = [
    Prisma.sql`r."status" IN ('QUEUED', 'RUNNING')`,
    Prisma.sql`(
      j."state"::text IN ('failed', 'cancelled')
      OR (j."id" IS NULL AND r."createdAt" < ${missingBefore})
    )`,
  ]
  if (filter.userId) conditions.push(Prisma.sql`r."userId" = ${filter.userId}`)
  if (filter.jobRunIds) conditions.push(Prisma.sql`r."id" IN (${Prisma.join(filter.jobRunIds)})`)

  const query = Prisma.sql`
    SELECT r."id", r."status"::text AS "status", r."kind"::text AS "kind",
           r."searchId", r."agentId", r."payload", j."state"::text AS "queueState"
    FROM "JobRun" r
    LEFT JOIN ${Prisma.raw(`"${JOB_BOSS_SCHEMA}"."job"`)} j ON j."id"::text = r."queueJobId"
    WHERE ${Prisma.join(conditions, " AND ")}
    ORDER BY r."createdAt" ASC
    LIMIT ${filter.limit ?? 200}
  `
  return prisma.$queryRaw<StuckJobRun[]>(query)
}

async function closeStuckJobRun(job: StuckJobRun) {
  const neverStarted = job.status === "QUEUED"
  const closed = await prisma.jobRun.updateMany({
    where: { id: job.id, status: job.status },
    data: {
      status: "FAILED",
      stage: neverStarted ? "Did not start" : "Interrupted",
      errorCode: neverStarted ? NEVER_STARTED_CODE : INTERRUPTED_CODE,
      errorMessage: neverStarted ? NEVER_STARTED_MESSAGE : INTERRUPTED_MESSAGE,
      completedAt: new Date(),
    },
  })
  if (!closed.count) return false

  if (job.searchId) {
    await prisma.searchHistory.updateMany({
      where: { id: job.searchId, status: { in: ["PENDING", "RUNNING"] } },
      data: { status: "FAILED" },
    })
  }

  const lockTime = (job.payload as { lockTime?: unknown } | null)?.lockTime
  if (job.kind === "AGENT_RUN" && job.agentId && typeof lockTime === "string") {
    const lockedAt = new Date(lockTime)
    if (!Number.isNaN(lockedAt.getTime())) {
      await prisma.aiAgent.updateMany({
        where: { id: job.agentId, schedulerLockAt: lockedAt },
        data: { schedulerLockAt: null },
      })
    }
  }
  return true
}

export async function reconcileStuckJobRuns(
  filter: { userId?: string; jobRunIds?: string[]; limit?: number } = {}
) {
  const stuck = await findStuckJobRuns(filter)
  let closed = 0
  for (const job of stuck) {
    if (await closeStuckJobRun(job)) closed++
  }
  return { found: stuck.length, closed }
}

/** Best effort: a status read must never fail because the reconcile did. */
export async function reconcileQuietly(
  filter: { userId?: string; jobRunIds?: string[]; limit?: number }
) {
  try {
    return await reconcileStuckJobRuns(filter)
  } catch (error) {
    console.warn("[Jobs] Stuck job reconcile failed", (error as Error).message)
    return { found: 0, closed: 0 }
  }
}

const SWEEP_INTERVAL_MS = 5 * 60 * 1000

export function startStuckJobSweeper() {
  const g = globalThis as typeof globalThis & { pipeLeadsStuckJobSweeper?: boolean }
  if (g.pipeLeadsStuckJobSweeper) return
  g.pipeLeadsStuckJobSweeper = true
  const tick = async () => {
    const result = await reconcileQuietly({ limit: 200 })
    if (result.closed > 0) console.log("[Jobs] Closed stuck job runs:", result)
    setTimeout(tick, SWEEP_INTERVAL_MS).unref()
  }
  setTimeout(tick, 30_000).unref()
}
