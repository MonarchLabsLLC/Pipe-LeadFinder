/**
 * treg billing. treg (https://treg.to) bills our team per call in micro-USD and
 * returns the charge in the X-Treg-Cost-Micro header. We pass that cost on to
 * the customer at TREG_PRICE_MULTIPLIER times (default 2, so double our cost),
 * converted to PipeLeads display credits.
 *
 * The customer pays only for results we keep: a lead saved by a treg search, or
 * an email or phone treg found. A treg miss is never charged to the customer.
 */
import { DISPLAY_CREDITS_PER_USD } from "@/lib/pipeleads-credit-pricing"

export const TREG_DEFAULT_MULTIPLIER = 2
/** Smallest charge: 0.1 display credit (1 fixed ScaleCredits unit). */
export const TREG_MIN_DISPLAY_CREDITS = 0.1

export type TregChargeKind = "search" | "email" | "phone"

/** What treg cost us for one lead, stored on Lead.rawData.tregCharges. */
export type TregLeadCharges = Partial<Record<TregChargeKind, number>>

export function tregMultiplier(env: NodeJS.ProcessEnv = process.env): number {
  const parsed = Number(env.TREG_PRICE_MULTIPLIER)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : TREG_DEFAULT_MULTIPLIER
}

/**
 * Display credits for a treg cost: cost x multiplier, priced at
 * DISPLAY_CREDITS_PER_USD, rounded up to one decimal. Zero cost is free.
 */
export function tregDisplayCredits(costMicro: number, multiplier = tregMultiplier()): number {
  if (!Number.isFinite(costMicro) || costMicro <= 0) return 0
  const usd = (costMicro / 1_000_000) * multiplier
  const tenths = Math.ceil(Math.round(usd * DISPLAY_CREDITS_PER_USD * 10 * 1e6) / 1e6)
  return Math.max(TREG_MIN_DISPLAY_CREDITS, tenths / 10)
}

function chargesOf(rawData: unknown): TregLeadCharges | null {
  if (!rawData || typeof rawData !== "object" || Array.isArray(rawData)) return null
  const charges = (rawData as { tregCharges?: unknown }).tregCharges
  if (!charges || typeof charges !== "object" || Array.isArray(charges)) return null
  return charges as TregLeadCharges
}

/** The treg cost carried by a set of leads, per kind, in micro-USD. */
export function sumTregCostMicro(
  leads: Array<{ rawData?: unknown } | null | undefined>
): Record<TregChargeKind, number> {
  const totals: Record<TregChargeKind, number> = { search: 0, email: 0, phone: 0 }
  for (const lead of leads) {
    const charges = chargesOf(lead?.rawData)
    if (!charges) continue
    for (const kind of Object.keys(totals) as TregChargeKind[]) {
      const value = Number(charges[kind])
      if (Number.isFinite(value) && value > 0) totals[kind] += Math.round(value)
    }
  }
  return totals
}

export function totalTregCostMicro(totals: Record<TregChargeKind, number>): number {
  return totals.search + totals.email + totals.phone
}

/** True when this lead came from a treg search, not an Apify actor. */
export function isTregSearchLead(lead: { rawData?: unknown } | null | undefined): boolean {
  const raw = lead?.rawData
  return Boolean(
    raw && typeof raw === "object" && !Array.isArray(raw) &&
      (raw as { tregSearch?: unknown }).tregSearch === true
  )
}

/**
 * Split one call's cost across the leads it produced, in whole micro-USD, so
 * the sum of the parts is the whole. The first leads take the remainder.
 */
export function splitCostMicro(costMicro: number, parts: number): number[] {
  if (parts <= 0) return []
  const total = Math.max(0, Math.round(costMicro))
  const base = Math.floor(total / parts)
  const remainder = total - base * parts
  return Array.from({ length: parts }, (_, index) => base + (index < remainder ? 1 : 0))
}
