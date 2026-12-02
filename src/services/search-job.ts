import { z } from "zod"
import type { SearchType } from "@/generated/prisma/enums"
import type { CreditAction } from "@/services/credits-service"
import { prisma } from "@/lib/prisma"
import { createAndEnqueueJob, updateJobProgress } from "@/lib/jobs/service"
import {
  assertSearchConfigured,
  executeSearch,
} from "@/services/search-service"
import {
  markSearchFailed,
  persistSearchResults,
  type DuplicatePolicy,
} from "@/services/search-persistence"
import { deductCredits } from "@/lib/credit-guard"
import { ensureCreditsAvailable } from "@/services/credits-service"
import { LEAD_SOURCE_CREDITS, LeadSourceError, sumFirecrawlCharges, type FirecrawlChargeCounts } from "@/lib/lead-sources"
import { getLeadSources } from "@/services/lead-source-service"
import {
  requireApprovedJob,
  chargeApprovedJob,
} from "@/server/focused-agent/job-guard"

const searchJobPayloadSchema = z.object({
  userId: z.string().min(1),
  userEmail: z.string().email().nullable().optional(),
  searchId: z.string().min(1),
  listId: z.string().min(1),
  searchType: z.enum(["PEOPLE", "LOCAL", "COMPANY", "DOMAIN", "INFLUENCER"]),
  searchParams: z.record(z.string(), z.unknown()),
  duplicatePolicy: z.enum(["ONLY_NEW", "ADD_EXISTING", "RETURN_ALL"]),
  focusedAgentApprovalId: z.string().uuid().optional(),
  firecrawlCharges: z.object({
    websiteEmail: z.number().int().nonnegative(),
    findings: z.number().int().nonnegative(),
    workEmail: z.number().int().nonnegative(),
  }).optional(),
})

export type SearchJobPayload = z.infer<typeof searchJobPayloadSchema>

function creditAction(type: SearchType): CreditAction {
  const actions: Record<SearchType, CreditAction> = {
    PEOPLE: "search:people",
    LOCAL: "search:local",
    COMPANY: "search:company",
    DOMAIN: "search:domain",
    INFLUENCER: "search:influencer",
  }
  return actions[type]
}

function billableCount(
  type: SearchType,
  leads: Array<{ email?: string | null }>
) {
  if (type === "LOCAL" || type === "DOMAIN") {
    return leads.filter((lead) => Boolean(lead.email)).length
  }
  return leads.length
}

const APIFY_REQUIRED = "People, local, company, domain, and influencer search use Apify. Turn Apify on under Lead sources."

async function chargeFirecrawl(
  userId: string,
  email: string | null | undefined,
  counts: FirecrawlChargeCounts,
  meta: { listId: string; searchId: string; jobRunId: string; searchType: string }
) {
  const charges = [
    ["firecrawl:website-email", counts.websiteEmail],
    ["firecrawl:findings", counts.findings],
    ["firecrawl:work-email", counts.workEmail],
  ] as const
  for (const [action, count] of charges) {
    if (count <= 0) continue
    await deductCredits(userId, action, count, meta, email)
  }
}

export async function enqueueSearchJob(input: {
  userId: string
  userEmail?: string | null
  searchType: SearchType
  listId: string
  searchParams: Record<string, unknown>
  duplicatePolicy?: DuplicatePolicy
  idempotencyKey?: string | null
  focusedAgentApprovalId?: string
}) {
  assertSearchConfigured(input.searchType, input.searchParams)
  const sources = await getLeadSources(input.userId)
  if (!sources.apify) throw new LeadSourceError(APIFY_REQUIRED)
  if (input.idempotencyKey) {
    const existing = await prisma.jobRun.findUnique({
      where: {
        userId_idempotencyKey: {
          userId: input.userId,
          idempotencyKey: input.idempotencyKey.trim(),
        },
      },
      include: { search: true },
    })
    if (existing?.search) return { search: existing.search, job: existing }
  }
  const search = await prisma.searchHistory.create({
    data: {
      userId: input.userId,
      listId: input.listId,
      searchType: input.searchType,
      parameters: JSON.parse(
        JSON.stringify({
          ...input.searchParams,
          duplicatePolicy: input.duplicatePolicy ?? "ONLY_NEW",
        })
      ),
      status: "PENDING",
    },
  })

  try {
    const job = await createAndEnqueueJob({
      userId: input.userId,
      kind: "SEARCH",
      idempotencyKey: input.idempotencyKey || undefined,
      listId: input.listId,
      searchId: search.id,
      ...(input.focusedAgentApprovalId ? { retryLimit: 0 } : {}),
      payload: JSON.parse(
        JSON.stringify({
          userId: input.userId,
          userEmail: input.userEmail ?? null,
          searchId: search.id,
          listId: input.listId,
          searchType: input.searchType,
          searchParams: input.searchParams,
          duplicatePolicy: input.duplicatePolicy ?? "ONLY_NEW",
          ...(input.focusedAgentApprovalId
            ? { focusedAgentApprovalId: input.focusedAgentApprovalId }
            : {}),
        })
      ),
    })
    if (job.searchId !== search.id) {
      await prisma.searchHistory.delete({ where: { id: search.id } })
      const existingSearch = job.searchId
        ? await prisma.searchHistory.findUnique({ where: { id: job.searchId } })
        : null
      if (!existingSearch)
        throw new Error("Idempotent search job is missing its search record")
      return { search: existingSearch, job }
    }
    return { search, job }
  } catch (error) {
    await markSearchFailed(search.id)
    throw error
  }
}

export async function processSearchJob(jobRunId: string) {
  const jobRun = await prisma.jobRun.findUnique({ where: { id: jobRunId } })
  if (!jobRun) throw new Error("Search job not found")
  const payload = searchJobPayloadSchema.parse(jobRun.payload)
  const approval = payload.focusedAgentApprovalId
    ? await requireApprovedJob(jobRunId)
    : null
  const searchRecord = await prisma.searchHistory.findUnique({
    where: { id: payload.searchId },
    select: { apifyRunId: true, status: true, billableCount: true, resultCount: true },
  })

  // A retry after the results were saved (and the billable count recorded in
  // the same transaction) only finishes the charge. The charge key is stable
  // per job, so it is never applied twice; and the saved leads are not seen as
  // duplicates that would make the retry charge nothing.
  const resumeCharge =
    searchRecord?.status === "COMPLETED" && typeof searchRecord.billableCount === "number"

  if (!resumeCharge && !approval) {
    // Pre-check before paying the provider: refuse only a negative balance,
    // fail closed when it cannot be read. (Approved Agent jobs are checked in
    // requireApprovedJob.)
    const check = await ensureCreditsAvailable(payload.userId, payload.userEmail)
    if (!check.ok) {
      await markSearchFailed(payload.searchId)
      throw new Error(check.message || "Credit check failed")
    }
  }

  if (!resumeCharge)
    await Promise.all([
      prisma.searchHistory.update({
        where: { id: payload.searchId },
        data: { status: "RUNNING" },
      }),
      updateJobProgress(jobRunId, {
        stage: "Running provider search",
        current: 0,
        total: 3,
        status: "RUNNING",
      }),
    ])

  const persistedRef = { value: resumeCharge }
  try {
    let providerResultCount = searchRecord?.resultCount ?? 0
    let resultCount = searchRecord?.resultCount ?? 0
    let charged = searchRecord?.billableCount ?? 0
    if (!resumeCharge) {
      const sources = approval
        ? { apify: true, firecrawl: false }
        : await getLeadSources(payload.userId)
      if (!sources.apify) {
        await markSearchFailed(payload.searchId)
        throw new LeadSourceError(APIFY_REQUIRED)
      }
      const results = await executeSearch(
        payload.searchType,
        payload.searchParams,
        {
          firecrawl: sources.firecrawl,
          existingRunId: searchRecord?.apifyRunId,
          onRunStarted: async (apifyRunId) => {
            await prisma.searchHistory.update({
              where: { id: payload.searchId },
              data: { apifyRunId },
            })
          },
        }
      )
      await updateJobProgress(jobRunId, {
        stage: "Saving unique leads",
        current: 1,
        total: 3,
      })

      if (approval) await requireApprovedJob(jobRunId)
      if (approval && results.length > approval.cost.maximumUnits)
        throw new Error(
          "The provider exceeded the approved result limit; nothing was saved or charged"
        )
      const leads = await persistSearchResults({
        searchId: payload.searchId,
        userId: payload.userId,
        listId: payload.listId,
        searchType: payload.searchType,
        results,
        duplicatePolicy: payload.duplicatePolicy,
        billable: (saved) => billableCount(payload.searchType, saved),
        ...(approval
          ? {
              // A list created by this approval (versions.newList) has no
              // earlier version to compare with.
              expectedListVersion: (
                approval.versions.list as { updatedAt: string } | undefined
              )?.updatedAt,
            }
          : {}),
      })
      persistedRef.value = true
      providerResultCount = results.length
      resultCount = leads.length
      charged = billableCount(payload.searchType, leads)
      const chargedAfter = Date.now() - 10 * 60 * 1000
      const firecrawlCharges = sumFirecrawlCharges(
        leads.filter((lead) => {
          const created = new Date(lead.createdAt).getTime()
          return Number.isFinite(created) && created >= chargedAfter
        })
      )
      payload.firecrawlCharges = firecrawlCharges
      await prisma.jobRun.update({
        where: { id: jobRunId },
        data: {
          payload: JSON.parse(JSON.stringify({ ...payload, firecrawlCharges })),
        },
      })
      await prisma.searchHistory.update({
        where: { id: payload.searchId },
        data: {
          firecrawlCredits:
            firecrawlCharges.websiteEmail * LEAD_SOURCE_CREDITS.firecrawlWebsiteEmail +
            firecrawlCharges.findings * LEAD_SOURCE_CREDITS.firecrawlFindings +
            firecrawlCharges.workEmail * LEAD_SOURCE_CREDITS.firecrawlWorkEmail,
        },
      })
    }

    await updateJobProgress(jobRunId, {
      stage: "Recording credit usage",
      current: 2,
      total: 3,
    })
    if (approval)
      await chargeApprovedJob(
        approval,
        charged,
        `focused-agent:${approval.proposalId}:search`
      )
    else
      await deductCredits(
        payload.userId,
        creditAction(payload.searchType),
        charged,
        {
          listId: payload.listId,
          searchType: payload.searchType,
          searchId: payload.searchId,
          jobRunId,
        },
        payload.userEmail
      )
    if (payload.firecrawlCharges) {
      await chargeFirecrawl(
        payload.userId,
        payload.userEmail,
        payload.firecrawlCharges,
        {
          listId: payload.listId,
          searchType: payload.searchType,
          searchId: payload.searchId,
          jobRunId,
        }
      )
    }

    await updateJobProgress(jobRunId, {
      stage: "Completed",
      current: 3,
      total: 3,
    })
    return {
      searchId: payload.searchId,
      listId: payload.listId,
      providerResultCount,
      resultCount,
      duplicateCount: Math.max(0, providerResultCount - resultCount),
      billableCount: charged,
    }
  } catch (error) {
    // Keep a saved (COMPLETED) search as is so the retry charges its results.
    if (!persistedRef.value) await markSearchFailed(payload.searchId)
    throw error
  }
}
