import { generateText } from "ai"
import { tokenMeter } from "@/services/ai-usage"
import { prisma } from "@/lib/prisma"
import {
  assertSearchConfigured,
  executeSearch,
} from "@/services/search-service"
import { enrichEmailWithSource, enrichPhoneWithSource } from "@/services/enrich-service"
import { chargeEnrichment } from "@/services/enrichment-billing"
import {
  ensureCreditsAvailable,
  consumeTokenCredits,
  type CreditAction,
} from "@/services/credits-service"
import { deductCredits, deductTregCredits } from "@/lib/credit-guard"
import { LeadSourceError, noSearchSourceMessage, searchEngineFor, sumFirecrawlCharges } from "@/lib/lead-sources"
import { isTregSearchLead, sumTregCostMicro } from "@/lib/treg-pricing"
import { isTregConfigured } from "@/services/treg-client"
import { getLeadSources } from "@/services/lead-source-service"
import { CREDIT_COSTS } from "@/lib/pipeleads-credit-pricing"
import { reportAgentSearchCompleted } from "@/server/plugins/job-events"
import {
  getBusinessContext,
  getLeadContext,
  buildSystemPrompt,
  buildUserPrompt,
} from "@/services/ai-service"
import {
  getAiLanguageModel,
  getAiRuntimeConfig,
  resolveBilledModel,
} from "@/services/ai-runtime"
import type { AiAgent, Lead } from "@/generated/prisma/client"
import type { SearchType } from "@/generated/prisma/enums"
import { agentConfigSchema } from "@/lib/validators/agent"
import {
  markSearchFailed,
  persistSearchResults,
} from "@/services/search-persistence"
import { safeFetch } from "@/lib/safe-url"
import {
  companySearchSchema,
  domainSearchSchema,
  influencerSearchSchema,
  localSearchSchema,
  peopleSearchSchema,
} from "@/lib/validators/search"

const AGENT_AI_CONFIG = getAiRuntimeConfig("agent")

export type AgentSchedule = "manual" | "daily" | "weekly" | "monthly"

export interface AgentConfig {
  searchType?: SearchType
  searchDescription?: string
  searchLocation?: string
  searchParams?: Record<string, unknown>
  actions?: string[]
  connections?: string[]
  schedule?: AgentSchedule | string
  resultsLimit?: number
  listId?: string
  leadCount?: number
  lastScheduledRunAt?: string | null
  nextScheduledRunAt?: string | null
  lastScheduledStatus?: "running" | "completed" | "failed" | null
  lastScheduledError?: string | null
  schedulerLockAt?: string | null
  /** A plugin scheduled this agent: see ensureAgentCredits. */
  pluginGuard?: { proposalId: string; minimumCredits: number }
}

export interface AgentRunUser {
  id: string
  email?: string | null
}

export interface AgentRunResult {
  status: "completed"
  agentId: string
  searchId: string
  listId: string
  leadCount: number
  totalLeadCount: number
  actionsRun: string[]
  actionErrors?: Array<{ leadId: string; action: string; error: string }>
  webhookResults?: Array<{ url: string; status: number | string }>
}

export class AgentRunError extends Error {
  status: number
  code?: string
  purchaseUrl?: string
  searchId?: string

  constructor(
    message: string,
    options: {
      status?: number
      code?: string
      purchaseUrl?: string
      searchId?: string
    } = {}
  ) {
    super(message)
    this.name = "AgentRunError"
    this.status = options.status ?? 500
    this.code = options.code
    this.purchaseUrl = options.purchaseUrl
    this.searchId = options.searchId
  }
}

function jsonConfig(config: AgentConfig) {
  return JSON.parse(JSON.stringify(config))
}

function getSearchCreditAction(searchType: SearchType): CreditAction {
  switch (searchType) {
    case "PEOPLE":
      return "search:people"
    case "LOCAL":
      return "search:local"
    case "COMPANY":
      return "search:company"
    case "DOMAIN":
      return "search:domain"
    case "INFLUENCER":
      return "search:influencer"
  }
}

/** Leads billed at the Apify price; treg-search leads are billed at treg's cost. */
function countBillableSearchResults(searchType: SearchType, leads: Lead[]) {
  const apifyLeads = leads.filter((lead) => !isTregSearchLead(lead))
  if (searchType === "LOCAL" || searchType === "DOMAIN") {
    return apifyLeads.filter((lead) => Boolean(lead.email)).length
  }
  return apifyLeads.length
}

/**
 * `minimum` > 0 only for an agent a Scale Plugin Store plugin scheduled
 * (config.pluginGuard): such a run must never take the balance below zero, so
 * the balance must already cover the step's maximum cost.
 */
async function ensureAgentCredits(user: AgentRunUser, minimum = 0) {
  const check = await ensureCreditsAvailable(user.id, user.email)
  if (!check.ok) {
    throw new AgentRunError(check.message || "Insufficient credits", {
      status: check.status || 402,
      code: "INSUFFICIENT_CREDITS",
      purchaseUrl: process.env.SCALECREDITS_URL || "https://credits.scaleplus.gg",
    })
  }
  const available = check.balance?.availableCredits
  if (minimum > 0 && typeof available === "number" && available < minimum) {
    throw new AgentRunError(
      `This agent was scheduled by a plugin and needs up to ${minimum} Scale Credits before it runs. Add credits to continue.`,
      {
        status: 402,
        code: "INSUFFICIENT_CREDITS",
        purchaseUrl: process.env.SCALECREDITS_URL || "https://credits.scaleplus.gg",
      }
    )
  }
}

async function saveAiResult(
  user: AgentRunUser,
  leadId: string,
  actionType: "SUMMARY" | "DIRECT_MESSAGE"
) {
  const [leadContext, businessContext] = await Promise.all([
    getLeadContext(leadId, user.id),
    getBusinessContext(user.id),
  ])
  const systemPrompt = buildSystemPrompt(actionType, businessContext)
  const userPrompt = buildUserPrompt(actionType, leadContext)

  const { text, usage, response, providerMetadata } = await generateText({
    maxRetries: 0,
    model: getAiLanguageModel(AGENT_AI_CONFIG),
    system: systemPrompt,
    prompt: userPrompt,
    maxOutputTokens: 1_500,
  })

  const billedModel = resolveBilledModel(AGENT_AI_CONFIG, response?.modelId)
  // Charge first (durably queued if Micro is unavailable) so a failure saving
  // the result never skips billing for tokens already spent.
  if (usage?.inputTokens || usage?.outputTokens) {
    await consumeTokenCredits(
      user.id,
      {
        provider: AGENT_AI_CONFIG.provider,
        model: billedModel,
        ...tokenMeter(usage, providerMetadata),
        inputTokens: usage.inputTokens ?? 0,
        outputTokens: usage.outputTokens ?? 0,
        description: `Lead Finder AI agent (${actionType})`,
        metadata: { feature: "agent", actionType, leadId },
      },
      user.email
    )
  }

  await prisma.aiResult.create({
    data: {
      leadId,
      actionType,
      prompt: userPrompt,
      result: text,
      model: billedModel,
    },
  })
}

export async function runAgent(
  agent: AiAgent,
  user: AgentRunUser
): Promise<AgentRunResult> {
  const parsedConfig = agentConfigSchema.safeParse(agent.config ?? {})
  if (!parsedConfig.success) {
    throw new AgentRunError("Agent configuration is invalid", {
      status: 400,
      code: "INVALID_AGENT_CONFIG",
    })
  }
  const config = parsedConfig.data as AgentConfig

  if (!config.searchType) {
    throw new AgentRunError("Agent has no searchType configured", { status: 400 })
  }

  // A plugin-scheduled agent: the search's maximum, then one lookup's price
  // (or 1 credit for metered AI) before each later paid step.
  const guard = config.pluginGuard
  await ensureAgentCredits(user, guard?.minimumCredits ?? 0)

  const searchType = config.searchType
  const rawSearchParams: Record<string, unknown> = {
    ...config.searchParams,
    resultsLimit: config.resultsLimit ?? 10,
    listId: "agent-validation",
  }

  if (searchType === "LOCAL") {
    rawSearchParams.businessType = config.searchDescription
    rawSearchParams.location = config.searchLocation
  } else if (searchType === "DOMAIN") {
    rawSearchParams.companyNameOrWebsite = config.searchDescription
  } else {
    rawSearchParams.description = config.searchDescription
    rawSearchParams.location = config.searchLocation
  }

  const schema = {
    PEOPLE: peopleSearchSchema,
    LOCAL: localSearchSchema,
    COMPANY: companySearchSchema,
    DOMAIN: domainSearchSchema,
    INFLUENCER: influencerSearchSchema,
  }[searchType]
  const parsedSearch = schema.safeParse(rawSearchParams)
  if (!parsedSearch.success) {
    throw new AgentRunError(
      parsedSearch.error.issues[0]?.message || "Agent search configuration is invalid",
      { status: 400, code: "INVALID_SEARCH_CONFIG" }
    )
  }
  const {
    listId: _validationListId,
    duplicatePolicy,
    ...searchParams
  } = parsedSearch.data
  void _validationListId

  try {
    assertSearchConfigured(searchType, searchParams)
  } catch (error) {
    throw new AgentRunError(
      error instanceof Error ? error.message : "Search actor is not configured",
      { status: 503, code: "ACTOR_NOT_CONFIGURED" }
    )
  }

  let listId = config.listId
  if (listId) {
    const list = await prisma.leadList.findFirst({
      where: {
        id: listId,
        userId: user.id,
        type: searchType,
        status: "ACTIVE",
      },
      select: { id: true },
    })
    if (!list) {
      throw new AgentRunError(
        "The agent's target list is missing, archived, or belongs to another user",
        { status: 400, code: "INVALID_TARGET_LIST" }
      )
    }
  } else {
    const list = await prisma.leadList.create({
      data: {
        name: `${agent.name} - ${new Date().toLocaleDateString()}`,
        type: searchType,
        userId: user.id,
      },
    })
    listId = list.id
    await prisma.aiAgent.update({
      where: { id: agent.id },
      data: { config: jsonConfig({ ...config, listId }) },
    })
  }

  const searchHistory = await prisma.searchHistory.create({
    data: {
      userId: user.id,
      listId,
      searchType,
      parameters: JSON.parse(JSON.stringify(searchParams)),
      status: "PENDING",
    },
  })

  try {
    await prisma.searchHistory.update({
      where: { id: searchHistory.id },
      data: { status: "RUNNING" },
    })

    const sources = await getLeadSources(user.id)
    if (!searchEngineFor(searchType, sources, isTregConfigured())) {
      throw new LeadSourceError(noSearchSourceMessage(searchType))
    }
    const results = await executeSearch(searchType, searchParams, {
      firecrawl: sources.firecrawl,
      apify: sources.apify,
      treg: sources.treg,
      customer: user.id,
      tregKey: `PipeLeads:agent:${searchHistory.id}:treg`,
    })
    const leads = await persistSearchResults({
      searchId: searchHistory.id,
      userId: user.id,
      listId,
      searchType,
      results,
      duplicatePolicy,
      markCompleted: false,
    })

    await deductCredits(
      user.id,
      getSearchCreditAction(searchType),
      countBillableSearchResults(searchType, leads),
      { listId, searchType },
      user.email
    )
    const chargedAfter = Date.now() - 10 * 60 * 1000
    const firecrawlCharges = sumFirecrawlCharges(
      leads.filter((lead) => new Date(lead.createdAt).getTime() >= chargedAfter)
    )
    const firecrawlMeta = { listId, searchType }
    if (firecrawlCharges.websiteEmail) {
      await deductCredits(user.id, "firecrawl:website-email", firecrawlCharges.websiteEmail, firecrawlMeta, user.email)
    }
    if (firecrawlCharges.findings) {
      await deductCredits(user.id, "firecrawl:findings", firecrawlCharges.findings, firecrawlMeta, user.email)
    }
    if (firecrawlCharges.workEmail) {
      await deductCredits(user.id, "firecrawl:work-email", firecrawlCharges.workEmail, firecrawlMeta, user.email)
    }
    const tregCosts = sumTregCostMicro(
      leads.filter((lead) => new Date(lead.createdAt).getTime() >= chargedAfter)
    )
    for (const kind of ["search", "email", "phone"] as const) {
      if (tregCosts[kind] <= 0) continue
      await deductTregCredits(
        user.id,
        kind,
        tregCosts[kind],
        {
          ...firecrawlMeta,
          searchId: searchHistory.id,
          idempotencyKey: `PipeLeads:agent:${searchHistory.id}:treg:${kind}`,
        },
        user.email
      )
    }

    const actions = config.actions ?? []
    const actionErrors: Array<{ leadId: string; action: string; error: string }> = []

    for (const lead of leads) {
      if (actions.includes("enrich_email")) {
        if (!lead.email) {
          try {
            await ensureAgentCredits(user, guard ? CREDIT_COSTS["enrich:email"] : 0)
            const outcome = await enrichEmailWithSource(lead.id)
            const updated = outcome.lead
            if (updated.emailStatus === "FOUND" || updated.emailStatus === "POTENTIAL") {
              await chargeEnrichment(user.id, "email", outcome, { leadId: lead.id }, user.email)
            }
          } catch (err) {
            actionErrors.push({
              leadId: lead.id,
              action: "enrich_email",
              error: err instanceof Error ? err.message : "Unknown error",
            })
          }
        }
      }

      if (actions.includes("enrich_phone")) {
        if (!lead.phone) {
          try {
            await ensureAgentCredits(user, guard ? CREDIT_COSTS["enrich:phone"] : 0)
            const outcome = await enrichPhoneWithSource(lead.id)
            const updated = outcome.lead
            if (updated.phoneStatus === "FOUND") {
              await chargeEnrichment(user.id, "phone", outcome, { leadId: lead.id }, user.email)
            }
          } catch (err) {
            actionErrors.push({
              leadId: lead.id,
              action: "enrich_phone",
              error: err instanceof Error ? err.message : "Unknown error",
            })
          }
        }
      }

      if (actions.includes("ai_summary")) {
        try {
          await ensureAgentCredits(user, guard ? 1 : 0)
          await saveAiResult(user, lead.id, "SUMMARY")
        } catch (err) {
          actionErrors.push({
            leadId: lead.id,
            action: "ai_summary",
            error: err instanceof Error ? err.message : "Unknown error",
          })
        }
      }

      if (actions.includes("ai_direct_message")) {
        try {
          await ensureAgentCredits(user, guard ? 1 : 0)
          await saveAiResult(user, lead.id, "DIRECT_MESSAGE")
        } catch (err) {
          actionErrors.push({
            leadId: lead.id,
            action: "ai_direct_message",
            error: err instanceof Error ? err.message : "Unknown error",
          })
        }
      }
    }

    const finalLeads = leads.length
      ? await prisma.lead.findMany({ where: { id: { in: leads.map((lead) => lead.id) } } })
      : []
    const webhookResults: Array<{ url: string; status: number | string }> = []

    if (config.connections && config.connections.length > 0) {
      const payload = {
        agentId: agent.id,
        agentName: agent.name,
        searchType,
        listId,
        leadCount: finalLeads.length,
        leads: finalLeads.map((lead) => ({
          id: lead.id,
          fullName: lead.fullName,
          email: lead.email,
          phone: lead.phone,
          companyName: lead.companyName,
          location: lead.location,
        })),
        executedAt: new Date().toISOString(),
      }

      for (const url of config.connections) {
        try {
          const res = await safeFetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }, { timeoutMs: 10_000 })
          webhookResults.push({ url, status: res.status })
        } catch (err) {
          webhookResults.push({
            url,
            status: err instanceof Error ? err.message : "Failed",
          })
        }
      }
    }

    await prisma.searchHistory.update({
      where: { id: searchHistory.id },
      data: { status: "COMPLETED", resultCount: leads.length, listId },
    })
    // Scale Plugin Store: no-op when the channel is off; never throws.
    await reportAgentSearchCompleted({
      userId: user.id,
      agentId: agent.id,
      searchId: searchHistory.id,
      listId,
      searchType,
      resultCount: leads.length,
    })

    const updatedLeadCount = (config.leadCount ?? 0) + leads.length
    await prisma.aiAgent.update({
      where: { id: agent.id },
      data: {
        config: jsonConfig({
          ...config,
          listId,
          leadCount: updatedLeadCount,
        }),
      },
    })

    return {
      status: "completed",
      agentId: agent.id,
      searchId: searchHistory.id,
      listId,
      leadCount: leads.length,
      totalLeadCount: updatedLeadCount,
      actionsRun: actions,
      actionErrors: actionErrors.length > 0 ? actionErrors : undefined,
      webhookResults: webhookResults.length > 0 ? webhookResults : undefined,
    }
  } catch (error) {
    await markSearchFailed(searchHistory.id)

    if (error instanceof AgentRunError) {
      error.searchId = searchHistory.id
      throw error
    }

    const message = error instanceof Error ? error.message : "Agent execution failed"
    throw new AgentRunError(message, { status: 500, searchId: searchHistory.id })
  }
}

export function normalizeSchedule(value: unknown): AgentSchedule {
  if (value === "daily" || value === "weekly" || value === "monthly") return value
  return "manual"
}

export function getNextScheduledRunAt(schedule: unknown, from = new Date()) {
  const normalized = normalizeSchedule(schedule)
  const next = new Date(from)

  switch (normalized) {
    case "daily":
      next.setDate(next.getDate() + 1)
      return next.toISOString()
    case "weekly":
      next.setDate(next.getDate() + 7)
      return next.toISOString()
    case "monthly":
      next.setMonth(next.getMonth() + 1)
      return next.toISOString()
    case "manual":
    default:
      return null
  }
}

export function isScheduledAgentDue(config: AgentConfig, now = new Date()) {
  const schedule = normalizeSchedule(config.schedule)
  if (schedule === "manual") return false

  if (config.schedulerLockAt) {
    const lockAge = now.getTime() - new Date(config.schedulerLockAt).getTime()
    if (Number.isFinite(lockAge) && lockAge < 60 * 60 * 1000) return false
  }

  if (config.nextScheduledRunAt) {
    return new Date(config.nextScheduledRunAt).getTime() <= now.getTime()
  }

  if (!config.lastScheduledRunAt) return true

  const next = getNextScheduledRunAt(schedule, new Date(config.lastScheduledRunAt))
  return next ? new Date(next).getTime() <= now.getTime() : false
}

export function clearSchedulerLock(config: AgentConfig) {
  const nextConfig = { ...config }
  delete nextConfig.schedulerLockAt
  return nextConfig
}

export function serializeAgentConfig(config: AgentConfig) {
  return jsonConfig(config)
}
