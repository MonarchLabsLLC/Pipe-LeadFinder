/**
 * Which paid lead engines a workspace uses. Both default on.
 * There is no customer Firecrawl or Apollo key. Firecrawl runs on FIRECRAWL_API_KEY.
 * Apollo is not called directly. When a work email is missing, Firecrawl's own
 * data providers (Apollo is one of them) are called with that same Firecrawl key.
 */

export const LEAD_SOURCE_CREDITS = {
  apifyPeople: 50,
  apifyOther: 25,
  apifyEmail: 25,
  apifyPhone: 25,
  firecrawlWebsiteEmail: 10,
  firecrawlFindings: 30,
  firecrawlWorkEmail: 25,
} as const

export type LeadSourceSettings = {
  apify: boolean
  firecrawl: boolean
}

export const DEFAULT_LEAD_SOURCES: LeadSourceSettings = {
  apify: true,
  firecrawl: true,
}

export class LeadSourceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "LeadSourceError"
  }
}

export function leadSourceLabel(settings: LeadSourceSettings): string {
  if (settings.apify && settings.firecrawl) return "Apify + Firecrawl"
  if (settings.apify) return "Apify"
  if (settings.firecrawl) return "Firecrawl"
  return "No lead sources"
}

/** At least one engine has to stay on. The five searches need Apify. */
export function normalizeLeadSources(input: {
  apify?: boolean
  firecrawl?: boolean
}): LeadSourceSettings {
  const next = {
    apify: input.apify ?? true,
    firecrawl: input.firecrawl ?? true,
  }
  if (!next.apify && !next.firecrawl) {
    throw new LeadSourceError("Leave at least one lead source on.")
  }
  return next
}

export type FirecrawlChargeCounts = {
  websiteEmail: number
  findings: number
  workEmail: number
}

export function emptyFirecrawlCharges(): FirecrawlChargeCounts {
  return { websiteEmail: 0, findings: 0, workEmail: 0 }
}

export function sumFirecrawlCharges(
  leads: Array<{ rawData?: unknown } | null | undefined>
): FirecrawlChargeCounts {
  const counts = emptyFirecrawlCharges()
  for (const lead of leads) {
    const raw = lead?.rawData
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue
    const charges = (raw as { firecrawlCharges?: unknown }).firecrawlCharges
    if (!charges || typeof charges !== "object" || Array.isArray(charges)) continue
    const record = charges as Record<string, unknown>
    if (record.websiteEmail === true) counts.websiteEmail += 1
    if (record.findings === true) counts.findings += 1
    if (record.workEmail === true) counts.workEmail += 1
  }
  return counts
}

export function firecrawlChargeCredits(counts: FirecrawlChargeCounts): number {
  return (
    counts.websiteEmail * LEAD_SOURCE_CREDITS.firecrawlWebsiteEmail +
    counts.findings * LEAD_SOURCE_CREDITS.firecrawlFindings +
    counts.workEmail * LEAD_SOURCE_CREDITS.firecrawlWorkEmail
  )
}
