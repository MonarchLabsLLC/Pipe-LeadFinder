/**
 * Charge one email or phone lookup that found a new value. A value treg found
 * is billed at treg's cost times TREG_PRICE_MULTIPLIER; any other source at the
 * flat enrich price. Nothing is charged when nothing new was found.
 */
import { deductCredits, deductTregCredits } from "@/lib/credit-guard"
import type { EnrichmentOutcome } from "@/services/enrich-service"

export async function chargeEnrichment(
  userId: string,
  kind: "email" | "phone",
  outcome: Pick<EnrichmentOutcome, "source" | "tregCostMicro">,
  meta: { leadId: string; listId?: string; jobRunId?: string },
  email?: string | null
) {
  if (!outcome.source) return null
  if (outcome.source === "treg") {
    const key = meta.jobRunId
      ? `PipeLeads:${meta.jobRunId}:${meta.leadId}:treg:${kind}`
      : `PipeLeads:enrich:${meta.leadId}:treg:${kind}:${crypto.randomUUID()}`
    return deductTregCredits(userId, kind, outcome.tregCostMicro, { ...meta, idempotencyKey: key }, email)
  }
  return deductCredits(userId, kind === "email" ? "enrich:email" : "enrich:phone", 1, meta, email)
}
