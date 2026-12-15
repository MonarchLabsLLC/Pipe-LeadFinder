import type { LanguageModelUsage, ProviderMetadata } from "ai"
import type { TokenMeter } from "@/types/credits"

/** Read only the SDK's server-side accounting fields. Keep input tokens
 * inclusive of cache hits and preserve an explicitly reported zero cost. */
export function tokenMeter(
  usage?: Partial<LanguageModelUsage>,
  metadata?: ProviderMetadata
): TokenMeter {
  const router = metadata?.openrouter
  const accounting = router?.usage as { cost?: unknown; promptTokensDetails?: { cachedTokens?: number } } | undefined
  const cost = accounting?.cost ?? usage?.raw?.cost
  const cached = usage?.inputTokenDetails?.cacheReadTokens ?? accounting?.promptTokensDetails?.cachedTokens
  return {
    ...(typeof cost === "number" && Number.isFinite(cost) && cost >= 0 ? { providerCostUsd: cost } : {}),
    ...(typeof cached === "number" && Number.isSafeInteger(cached) && cached > 0 &&
      cached <= (usage?.inputTokens ?? 0) ? { cachedTokens: cached } : {}),
    ...(typeof router?.provider === "string" && router.provider ? { upstreamProvider: router.provider } : {}),
  }
}
