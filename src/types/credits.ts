/**
 * Credit System Types
 * Interfaces for integrating with ScaleCredits microservice
 */

/** Credit balance returned from the microservice */
export interface CreditBalance {
  userId: string
  availableCredits: number
  consumedCredits: number
  updatedAt: string | null
  metadata?: Record<string, unknown>
}

/** Result of a pre-operation credit availability check */
export interface CreditCheckResult {
  ok: boolean
  balance?: CreditBalance
  status?: number
  message?: string
}

/**
 * Per-action credit usage payload for PipeLeads.
 * The app sends action/result metadata and the microservice calculates the
 * final charge from the ScaleCredits model pricing table.
 */
export interface CreditUsagePayload {
  amount: number
  description: string
  metadata?: {
    appName?: string
    action?: string       // "search:people", "search:local", "enrich:email", etc.
    listId?: string
    leadId?: string
    searchType?: string
    resultCount?: number
    [key: string]: unknown
  }
}

export interface TokenMeter {
  cachedTokens?: number
  providerCostUsd?: number
  upstreamProvider?: string
}

/**
 * Token-based usage payload for AI operations — the same TextUsagePayload
 * shape ClickCampaigns sends to the ScaleCredits micro service
 * /credits/consume. The micro service prices it from the shared `pricing`
 * table (keyed by model) and applies the per-app multiplier for appName.
 */
export interface TokenUsagePayload extends TokenMeter {
  provider: "openrouter"
  model: string      // The model that answered this call
  inputTokens: number
  outputTokens: number
  description?: string
  metadata?: Record<string, unknown>
  idempotencyKey?: string
}

/** Response from the microservice /credits/consume endpoint */
export interface ConsumeCreditsResponse {
  success: boolean
  debited: number
  availableCredits: number
  consumedCredits?: number
  ledgerEntryId?: string
  error?: string
  /** Not settled yet: durably recorded and retried in the background. */
  queued?: boolean
  /** Micro answered 409 (balance already negative): recorded as owed. */
  owed?: boolean
}

/** Context value exposed by CreditsProvider */
export interface CreditsContextValue {
  balance: CreditBalance | null
  isLoading: boolean
  error: Error | null
  refetch: () => Promise<void>
  hasSufficientCredits: boolean
  formatCredits: (credits: number) => string
  purchaseUrl: string
  setActivePolling: (active: boolean) => void
}
