export const CREDIT_DISPLAY_SCALE = 10
export const DISPLAY_CREDITS_PER_USD = 200
export const TARGET_PEOPLE_SEARCH_DISPLAY_CREDITS = 50
export const TARGET_PEOPLE_SEARCH_USD =
  TARGET_PEOPLE_SEARCH_DISPLAY_CREDITS / DISPLAY_CREDITS_PER_USD

export const CREDIT_COSTS = {
  "search:people": 50, // per contact
  "search:local": 25, // per business (free if no email)
  "search:company": 25, // per company
  "search:domain": 25, // per contact
  "search:influencer": 25, // per profile
  "enrich:email": 25, // per lead
  "enrich:phone": 25, // per lead
  "firecrawl:website-email": 10, // only when a new email is kept
  "firecrawl:findings": 30, // per company with new facts
  "firecrawl:work-email": 25, // only when a new work email is kept
} as const

export const PIPELEADS_PRICING_MODELS = {
  "search:people": "pipeleads.search.people",
  "search:local": "pipeleads.search.local",
  "search:company": "pipeleads.search.company",
  "search:domain": "pipeleads.search.domain",
  "search:influencer": "pipeleads.search.influencer",
  "enrich:email": "pipeleads.enrich.email",
  "enrich:phone": "pipeleads.enrich.phone",
  "firecrawl:website-email": "pipeleads.firecrawl.website-email",
  "firecrawl:findings": "pipeleads.firecrawl.findings",
  "firecrawl:work-email": "pipeleads.firecrawl.work-email",
} as const

export type PipeLeadsCreditAction = keyof typeof CREDIT_COSTS

export interface PipeLeadsPricingItem {
  model: string
  action: PipeLeadsCreditAction
  label: string
  unit: string
  usdPerHit: number
  multiplier: number
  creditsPerHit: number
  configured: boolean
  updatedAt: string | null
}

export type PipeLeadsPricingMap = Partial<
  Record<PipeLeadsCreditAction, PipeLeadsPricingItem>
>

export function getScaledDisplayCredits(credits: number) {
  return credits
}

export function formatDisplayCredits(credits: number, locale?: string) {
  return credits.toLocaleString(locale, {
    maximumFractionDigits: Number.isInteger(credits) ? 0 : 2,
  })
}

export function getPipeLeadsCreditCost(
  action: PipeLeadsCreditAction,
  pricing?: PipeLeadsPricingMap | null
) {
  return pricing?.[action]?.creditsPerHit ?? CREDIT_COSTS[action]
}

export function formatScaledCreditLabel(baseCredits: number, unit: string) {
  return `${formatDisplayCredits(getScaledDisplayCredits(baseCredits))} credits / ${unit}`
}

export function formatScaledCreditText(baseCredits: number, unit: string) {
  return `${formatDisplayCredits(getScaledDisplayCredits(baseCredits))} credits per ${unit}`
}
