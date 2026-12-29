import { beforeEach, describe, expect, it, vi } from "vitest"

const db = vi.hoisted(() => ({
  $queryRaw: vi.fn(),
  jobRun: { updateMany: vi.fn() },
  searchHistory: { updateMany: vi.fn() },
  aiAgent: { updateMany: vi.fn() },
}))
vi.mock("@/lib/prisma", () => ({ prisma: db }))

const {
  reconcileStuckJobRuns,
  reconcileQuietly,
  findStuckJobRuns,
  NEVER_STARTED_CODE,
  INTERRUPTED_CODE,
} = await import("./reconcile")

function sqlText(call: unknown[]) {
  const query = call[0] as { sql?: string; strings?: string[] }
  return query.sql ?? (query.strings ?? []).join("?")
}

beforeEach(() => {
  vi.clearAllMocks()
  db.jobRun.updateMany.mockResolvedValue({ count: 1 })
  db.searchHistory.updateMany.mockResolvedValue({ count: 1 })
  db.aiAgent.updateMany.mockResolvedValue({ count: 1 })
})

describe("findStuckJobRuns", () => {
  it("only selects open rows whose queue job finished or is gone", async () => {
    db.$queryRaw.mockResolvedValue([])
    await findStuckJobRuns({ userId: "u1" })
    const sql = sqlText(db.$queryRaw.mock.calls[0])
    expect(sql).toContain(`r."status" IN ('QUEUED', 'RUNNING')`)
    expect(sql).toContain(`j."state"::text IN ('failed', 'cancelled')`)
    expect(sql).toContain(`"pgboss_pipeleads"."job"`)
    expect(sql).toContain(`r."userId" =`)
    expect(sql).not.toContain("'retry'")
  })

  it("returns nothing without querying for an empty id list", async () => {
    expect(await findStuckJobRuns({ jobRunIds: [] })).toEqual([])
    expect(db.$queryRaw).not.toHaveBeenCalled()
  })
})

describe("reconcileStuckJobRuns", () => {
  it("closes a never-started search and fails its search history", async () => {
    db.$queryRaw.mockResolvedValue([
      { id: "j1", status: "QUEUED", kind: "SEARCH", searchId: "s1", agentId: null, payload: {}, queueState: "failed" },
    ])
    expect(await reconcileStuckJobRuns({ userId: "u1" })).toEqual({ found: 1, closed: 1 })
    expect(db.jobRun.updateMany).toHaveBeenCalledWith({
      where: { id: "j1", status: "QUEUED" },
      data: expect.objectContaining({ status: "FAILED", errorCode: NEVER_STARTED_CODE }),
    })
    expect(db.searchHistory.updateMany).toHaveBeenCalledWith({
      where: { id: "s1", status: { in: ["PENDING", "RUNNING"] } },
      data: { status: "FAILED" },
    })
  })

  it("marks an interrupted running job without claiming nothing was charged", async () => {
    db.$queryRaw.mockResolvedValue([
      { id: "j2", status: "RUNNING", kind: "BULK_ENRICH_EMAIL", searchId: null, agentId: null, payload: {}, queueState: "failed" },
    ])
    await reconcileStuckJobRuns()
    const data = db.jobRun.updateMany.mock.calls[0][0].data
    expect(data.errorCode).toBe(INTERRUPTED_CODE)
    expect(data.errorMessage).not.toMatch(/nothing was charged/)
    expect(db.searchHistory.updateMany).not.toHaveBeenCalled()
  })

  it("releases only the agent lock this run took", async () => {
    const lockTime = "2026-12-29T18:00:02.000Z"
    db.$queryRaw.mockResolvedValue([
      { id: "j3", status: "QUEUED", kind: "AGENT_RUN", searchId: null, agentId: "a1", payload: { lockTime }, queueState: "failed" },
    ])
    await reconcileStuckJobRuns()
    expect(db.aiAgent.updateMany).toHaveBeenCalledWith({
      where: { id: "a1", schedulerLockAt: new Date(lockTime) },
      data: { schedulerLockAt: null },
    })
  })

  it("leaves a row that a worker changed in the meantime", async () => {
    db.$queryRaw.mockResolvedValue([
      { id: "j4", status: "QUEUED", kind: "SEARCH", searchId: "s4", agentId: null, payload: {}, queueState: "failed" },
    ])
    db.jobRun.updateMany.mockResolvedValue({ count: 0 })
    expect(await reconcileStuckJobRuns()).toEqual({ found: 1, closed: 0 })
    expect(db.searchHistory.updateMany).not.toHaveBeenCalled()
  })
})

describe("reconcileQuietly", () => {
  it("never throws into a status read", async () => {
    db.$queryRaw.mockRejectedValue(new Error("db down"))
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
    expect(await reconcileQuietly({ userId: "u1" })).toEqual({ found: 0, closed: 0 })
    warn.mockRestore()
  })
})
