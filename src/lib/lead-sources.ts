/**
 * Which paid lead engines a workspace uses. All default on.
 * There is no customer Firecrawl, Apollo or treg key. Firecrawl runs on FIRECRAWL_API_KEY
 * and treg runs on TREG_API_KEY; treg is skipped while that key is missing.
 * treg is billed at its real cost times TREG_PRICE_MULTIPLIER (src/lib/treg-pricing.ts).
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
  treg: boolean
}

export const DEFAULT_LEAD_SOURCES: LeadSourceSettings = {
  apify: true,
  firecrawl: true,
  treg: true,
}

/** Searches treg can run on its own when Apify is off. */
export const TREG_SEARCH_TYPES = ["PEOPLE", "DOMAIN"] as const

export function tregCanSearch(type: string): type is (typeof TREG_SEARCH_TYPES)[number] {
  return (TREG_SEARCH_TYPES as readonly string[]).includes(type)
}

/**
 * The engine that runs a search: Apify when it is on, else treg for people and
 * domain searches (when treg is on and configured), else nothing.
 */
export function searchEngineFor(
  type: string,
  settings: LeadSourceSettings,
  tregConfigured: boolean
): "apify" | "treg" | null {
  if (settings.apify) return "apify"
  if (settings.treg && tregConfigured && tregCanSearch(type)) return "treg"
  return null
}

export function noSearchSourceMessage(type: string) {
  return tregCanSearch(type)
    ? "People and domain search use Apify or treg. Turn one of them on under Lead sources."
    : "Local, company, and influencer search use Apify. Turn Apify on under Lead sources."
}

export class LeadSourceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "LeadSourceError"
  }
}

export function leadSourceLabel(settings: LeadSourceSettings): string {
  const names = [
    settings.apify ? "Apify" : null,
    settings.firecrawl ? "Firecrawl" : null,
    settings.treg ? "treg" : null,
  ].filter(Boolean)
  return names.length ? names.join(" + ") : "No lead sources"
}

/**
 * At least one engine has to stay on. Local, company, and influencer search
 * need Apify; people and domain search can run on treg.
 */
export function normalizeLeadSources(input: {
  apify?: boolean
  firecrawl?: boolean
  treg?: boolean
}): LeadSourceSettings {
  const next = {
    apify: input.apify ?? true,
    firecrawl: input.firecrawl ?? true,
    treg: input.treg ?? true,
  }
  if (!next.apify && !next.firecrawl && !next.treg) {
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
