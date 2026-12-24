import { enrichApifyClient } from "@/lib/apify"
import { prisma } from "@/lib/prisma"
import { extractPrimaryEmail } from "@/lib/contact-info"
import { findWebsiteEmails } from "@/lib/website-email-discovery"
import { LeadSourceError } from "@/lib/lead-sources"
import { getLeadSources } from "@/services/lead-source-service"
import { applyFirecrawlResearch, productionResearchDeps } from "@/services/firecrawl-research"
import type { Lead } from "@/generated/prisma/client"
import { isTregConfigured } from "@/services/treg-client"
import { findTregEmail, findTregPhone, tregIdentity } from "@/services/treg-leads"

/**
 * Where an enrichment's value came from. A value treg found is billed at
 * treg's cost (src/services/enrichment-billing.ts); the others at the flat
 * enrich price.
 */
export type EnrichmentSource = "apify" | "firecrawl" | "website" | "treg"

export type EnrichmentOutcome = {
  lead: Lead
  /** Set only when this call found a new value. */
  source: EnrichmentSource | null
  /** What treg charged our team for this lookup, micro-USD (0 when unused). */
  tregCostMicro: number
}

function rawObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as Record<string, unknown>) }
    : {}
}

/**
 * treg runs for ordinary lookups only. An approved Agent job (guard) runs
 * exactly the sources it was approved and priced with.
 */
function tregUsable(enabled: boolean, guard?: EnrichmentGuard) {
  return enabled && !guard && isTregConfigured()
}

// Optional approval guard keeps the ordinary product API compatible while making
// Agent writes compare-and-swap against the exact reviewed, user-owned record.
export type EnrichmentGuard = {
  userId: string
  version: string
  beforePersist: () => Promise<void>
}
function guardedWhere(leadId: string, guard?: EnrichmentGuard) {
  return {
    id: leadId,
    ...(guard
      ? { userId: guard.userId, updatedAt: new Date(guard.version) }
      : {}),
  }
}

// ---------------------------------------------------------------------------
// Actor IDs from environment
// ---------------------------------------------------------------------------

function getEmailActorId(): string {
  const actorId = process.env.APIFY_ACTOR_ENRICH_EMAIL
  if (!actorId) throw new Error("APIFY_ACTOR_ENRICH_EMAIL is not configured")
  return actorId
}

function getPhoneActorId(): string {
  const actorId = process.env.APIFY_ACTOR_ENRICH_PHONE
  if (!actorId) throw new Error("APIFY_ACTOR_ENRICH_PHONE is not configured")
  return actorId
}

// ---------------------------------------------------------------------------
// Build actor input from lead data
// ---------------------------------------------------------------------------

function buildEmailActorInputs(lead: Lead): Record<string, unknown>[] {
  return lead.linkedinUrl ? [{ linkedin_url: [lead.linkedinUrl] }] : []
}

function buildPhoneActorInput(lead: Lead): Record<string, unknown> {
  if (!lead.linkedinUrl) {
    throw new Error("A LinkedIn profile URL is required for phone enrichment")
  }
  return { linkedin_url: [lead.linkedinUrl] }
}

// ---------------------------------------------------------------------------
// Parse actor results
// ---------------------------------------------------------------------------

function parseEmailResult(items: Record<string, unknown>[]): {
  email: string | null
  emailStatus: "FOUND" | "NOT_FOUND" | "POTENTIAL"
} {
  if (!items.length) {
    return { email: null, emailStatus: "NOT_FOUND" }
  }

  const matchedItem = items.find((candidate) => extractPrimaryEmail(candidate))
  const email = matchedItem ? extractPrimaryEmail(matchedItem) : null

  if (!email) {
    return { email: null, emailStatus: "NOT_FOUND" }
  }

  // Some actors indicate confidence/verification status
  const verified =
    matchedItem?.verified ?? matchedItem?.isVerified ?? matchedItem?.status
  const status =
    verified === false || verified === "unverified" || verified === "potential"
      ? "POTENTIAL"
      : "FOUND"

  return { email, emailStatus: status }
}

function parsePhoneResult(items: Record<string, unknown>[]): {
  phone: string | null
  phoneStatus: "FOUND" | "NOT_FOUND"
} {
  if (!items.length) {
    return { phone: null, phoneStatus: "NOT_FOUND" }
  }

  const item = items[0]
  const rawPhone =
    item.first_mobile_number ||
    item.phone ||
    item.phoneNumber ||
    item.contact_phone
  const phone =
    typeof rawPhone === "string" && rawPhone.trim() ? rawPhone.trim() : null

  if (!phone) {
    return { phone: null, phoneStatus: "NOT_FOUND" }
  }

  return { phone, phoneStatus: "FOUND" }
}

// ---------------------------------------------------------------------------
// Enrich email for a single lead
// ---------------------------------------------------------------------------

export async function enrichEmail(leadId: string, guard?: EnrichmentGuard) {
  return (await enrichEmailWithSource(leadId, guard)).lead
}

export async function enrichEmailWithSource(
  leadId: string,
  guard?: EnrichmentGuard
): Promise<EnrichmentOutcome> {
  const lead = await prisma.lead.findUnique({
    where: guardedWhere(leadId, guard),
  })
  if (!lead) throw new Error(`Lead not found: ${leadId}`)
  if (
    lead.email &&
    (lead.emailStatus === "FOUND" || lead.emailStatus === "POTENTIAL")
  ) {
    return { lead, source: null, tregCostMicro: 0 }
  }

  const sources = await getLeadSources(lead.userId)
  const useTreg = tregUsable(sources.treg, guard)
  if (!sources.apify && !sources.firecrawl && !useTreg) {
    throw new LeadSourceError("Turn a lead source on to look up an email.")
  }
  let source: EnrichmentSource | null = null
  let tregCostMicro = 0
  const inputs = sources.apify ? buildEmailActorInputs(lead) : []
  let email: string | null = null
  let emailStatus: "FOUND" | "NOT_FOUND" | "POTENTIAL" = "NOT_FOUND"
  let researchedRaw: Record<string, unknown> | null = null

  if (inputs.length) {
    try {
      const actorId = getEmailActorId()
      for (const input of inputs) {
        const run = await enrichApifyClient.actor(actorId).call(input)
        const { items } = await enrichApifyClient
          .dataset(run.defaultDatasetId)
          .listItems()

        const parsed = parseEmailResult(items as Record<string, unknown>[])
        if (parsed.email) {
          email = parsed.email
          emailStatus = parsed.emailStatus
          source = "apify"
          break
        }
      }
    } catch (error) {
      console.error("Email enrichment actor attempt failed:", error)
    }
  }

  if (!email && sources.firecrawl) {
    const [researched] = await applyFirecrawlResearch(
      [lead as unknown as Record<string, unknown>],
      productionResearchDeps()
    )
    const found = typeof researched?.email === "string" ? researched.email : null
    if (found) {
      email = found
      const raw = researched?.rawData
      const viaProvider = Boolean(
        raw && typeof raw === "object" && "workEmailSource" in raw
      )
      emailStatus = viaProvider ? "FOUND" : "POTENTIAL"
      source = "firecrawl"
    }
    if (researched?.rawData && typeof researched.rawData === "object") {
      const rest = { ...(researched.rawData as Record<string, unknown>) }
      delete rest.firecrawlCharges
      delete rest.firecrawlCredits
      if (Object.keys(rest).length) researchedRaw = rest
    }
  }

  // treg tries its email providers in turn. Its answer is the provider's best
  // match, so it is kept as POTENTIAL until someone verifies it.
  if (!email && useTreg && tregIdentity(lead as unknown as Record<string, unknown>)) {
    const found = await findTregEmail(lead as unknown as Record<string, unknown>, {
      customer: lead.userId,
    })
    if (found.value) {
      email = found.value
      emailStatus = "POTENTIAL"
      source = "treg"
      tregCostMicro = found.costMicro
      researchedRaw = {
        ...(researchedRaw ?? rawObject(lead.rawData)),
        workEmailSource: { via: "treg", email: found.value, servedBy: found.servedBy },
      }
    }
  }

  if (!email && !sources.firecrawl) {
    const websiteEmails = await findWebsiteEmails(lead.companyWebsite, 1)
    if (websiteEmails[0]) {
      email = websiteEmails[0]
      emailStatus = "POTENTIAL"
      source = "website"
    }
  }

  await guard?.beforePersist()
  const updated = await prisma.lead.update({
    where: guardedWhere(leadId, guard),
    data: {
      email: email ?? lead.email,
      emailStatus: email || !lead.email ? emailStatus : lead.emailStatus,
      ...(researchedRaw ? { rawData: researchedRaw as object } : {}),
    },
  })

  return { lead: updated, source: email ? source : null, tregCostMicro: email ? tregCostMicro : 0 }
}

// ---------------------------------------------------------------------------
// Enrich phone for a single lead
// ---------------------------------------------------------------------------

export async function enrichPhone(leadId: string, guard?: EnrichmentGuard) {
  return (await enrichPhoneWithSource(leadId, guard)).lead
}

export async function enrichPhoneWithSource(
  leadId: string,
  guard?: EnrichmentGuard
): Promise<EnrichmentOutcome> {
  const lead = await prisma.lead.findUnique({
    where: guardedWhere(leadId, guard),
  })
  if (!lead) throw new Error(`Lead not found: ${leadId}`)
  if (lead.phone && lead.phoneStatus === "FOUND") {
    return { lead, source: null, tregCostMicro: 0 }
  }

  const sources = await getLeadSources(lead.userId)
  const useTreg = tregUsable(sources.treg, guard)
  if (!sources.apify && !useTreg) {
    throw new LeadSourceError("Phone lookup uses Apify or treg. Turn one of them on under Lead sources.")
  }

  let phone: string | null = null
  let phoneStatus: "FOUND" | "NOT_FOUND" = "NOT_FOUND"
  let source: EnrichmentSource | null = null
  let tregCostMicro = 0
  let rawData: Record<string, unknown> | null = null

  if (sources.apify && lead.linkedinUrl) {
    const actorId = getPhoneActorId()
    const input = buildPhoneActorInput(lead)
    try {
      const run = await enrichApifyClient.actor(actorId).call(input)
      const { items } = await enrichApifyClient.dataset(run.defaultDatasetId).listItems()
      const parsed = parsePhoneResult(items as Record<string, unknown>[])
      phone = parsed.phone
      phoneStatus = parsed.phoneStatus
      if (phone) source = "apify"
    } catch (error) {
      // With treg on, a failed actor run falls through to treg.
      if (!useTreg) throw error
      console.error("Phone enrichment actor attempt failed:", error)
    }
  } else if (!useTreg) {
    // Keep the existing message when only Apify can run.
    buildPhoneActorInput(lead)
  }

  if (!phone && useTreg && tregIdentity(lead as unknown as Record<string, unknown>, true)) {
    const found = await findTregPhone(lead as unknown as Record<string, unknown>, {
      customer: lead.userId,
    })
    if (found.value) {
      phone = found.value
      phoneStatus = "FOUND"
      source = "treg"
      tregCostMicro = found.costMicro
      rawData = {
        ...rawObject(lead.rawData),
        phoneSource: { via: "treg", servedBy: found.servedBy },
      }
    }
  }

  await guard?.beforePersist()
  const updated = await prisma.lead.update({
    where: guardedWhere(leadId, guard),
    data: {
      phone: phone ?? lead.phone,
      phoneStatus: phone || !lead.phone ? phoneStatus : lead.phoneStatus,
      ...(rawData ? { rawData: rawData as object } : {}),
    },
  })

  return { lead: updated, source: phone ? source : null, tregCostMicro: phone ? tregCostMicro : 0 }
}

// ---------------------------------------------------------------------------
// Bulk enrich all eligible leads in a list
// ---------------------------------------------------------------------------

export async function enrichBulk(listId: string) {
  // Get all leads in this list where email is NOT_FOUND or UNKNOWN
  const entries = await prisma.leadListEntry.findMany({
    where: {
      listId,
      lead: {
        emailStatus: { in: ["NOT_FOUND", "UNKNOWN"] },
      },
    },
    include: { lead: true },
  })

  let enriched = 0
  let attempted = 0
  const batchSize = 3

  for (let index = 0; index < entries.length; index += batchSize) {
    const batch = entries.slice(index, index + batchSize)
    const results = await Promise.all(
      batch.map(async (entry) => {
        try {
          const updated = await enrichEmail(entry.leadId)
          return Boolean(
            updated.email &&
            (updated.emailStatus === "FOUND" ||
              updated.emailStatus === "POTENTIAL")
          )
        } catch {
          // Continue with next lead if one fails
          console.error(`Failed to enrich lead ${entry.leadId}`)
          return false
        }
      })
    )

    attempted += batch.length
    for (const didEnrich of results) {
      if (didEnrich) {
        enriched += 1
      }
    }
  }

  return { enriched, attempted, total: entries.length }
}
