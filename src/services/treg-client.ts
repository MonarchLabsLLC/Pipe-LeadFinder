/**
 * Minimal treg (https://treg.to) client. treg is a tool catalog: one key calls
 * people search, email find and phone find across many data providers, and
 * treg falls back to the next provider when one misses.
 *
 * Server only. The key is TREG_API_KEY (a team API key from the treg
 * dashboard). It is never sent to the browser.
 *
 * Every call is tagged with X-Treg-Meta (customer and feature) so treg's ledger
 * can be reconciled per customer, and capped with X-Treg-Route-Max-Cost.
 */

const DEFAULT_BASE_URL = "https://treg.to"
const DEFAULT_TIMEOUT_MS = 75_000
const DEFAULT_MAX_COST_USD = 0.1

export type TregCallOptions = {
  /** Lead Finder user (tenant) the call is for. Sent as the customer tag. */
  customer?: string | null
  /** What the call is for, e.g. "people-search". Sent as the feature tag. */
  feature: string
  /** Ceiling for the whole routed call in USD. */
  maxCostUsd?: number
  /** Same key on a retry returns treg's stored answer at no charge. */
  idempotencyKey?: string
  timeoutMs?: number
  /** treg's Flash route: the same lookup tuned for price and speed, without the extra verification pass. */
  flash?: boolean
  fetchImpl?: typeof fetch
}

export type TregCallResult = {
  ok: boolean
  status: number
  /** What treg charged our team for this call, in micro-USD. */
  costMicro: number
  /** treg says the provider accepted the request and found no match. */
  empty: boolean
  servedBy: string | null
  body: Record<string, unknown> | null
  error?: string
}

export class TregNotConfiguredError extends Error {
  constructor() {
    super("treg is not configured. Add TREG_API_KEY.")
    this.name = "TregNotConfiguredError"
  }
}

export function isTregConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.TREG_API_KEY?.trim())
}

function baseUrl(): string {
  return (process.env.TREG_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, "")
}

export function tregMaxCostUsd(env: NodeJS.ProcessEnv = process.env): number {
  const parsed = Number(env.TREG_MAX_COST_PER_CALL_USD)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MAX_COST_USD
}

/** A treg tag value: letters, digits and a few separators, at most 64 chars. */
export function tregTagValue(value: string): string {
  return value.replace(/[^A-Za-z0-9._:@-]/g, "_").slice(0, 64)
}

function readCostMicro(response: Response, body: Record<string, unknown> | null): number {
  // A replay (same Idempotency-Key) is free on treg's side, but it hands back
  // the answer we already paid for once. Bill that first charge, once.
  if (response.headers.get("x-treg-idempotent-replay") === "true") {
    const original = Number(response.headers.get("x-treg-original-cost-micro"))
    if (Number.isFinite(original) && original >= 0) return Math.round(original)
  }
  const header = Number(response.headers.get("x-treg-cost-micro"))
  if (Number.isFinite(header) && header >= 0) return Math.round(header)
  const meta = body?._treg
  if (meta && typeof meta === "object") {
    const charged = Number((meta as { charged_micro?: unknown }).charged_micro)
    if (Number.isFinite(charged) && charged >= 0) return Math.round(charged)
  }
  return 0
}

/**
 * POST a JSON body to one treg tool id. Never throws for an HTTP or network
 * failure: the result says ok: false and what was charged (a failed call
 * carries no charge). Throws only when TREG_API_KEY is missing.
 */
export async function callTreg(
  toolId: string,
  payload: Record<string, unknown>,
  options: TregCallOptions
): Promise<TregCallResult> {
  const token = process.env.TREG_API_KEY?.trim()
  if (!token) throw new TregNotConfiguredError()

  const tags = [`feature=${tregTagValue(options.feature)}`, "app=pipeleads-leadfinder"]
  if (options.customer) tags.unshift(`customer=${tregTagValue(options.customer)}`)

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Treg-Token": token,
    "X-Treg-Meta": tags.join(", "),
    "X-Treg-Route-Max-Cost": String(options.maxCostUsd ?? tregMaxCostUsd()),
  }
  if (options.flash) headers["X-Treg-Route"] = "flash"
  if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey.slice(0, 200)

  const doFetch = options.fetchImpl ?? fetch
  try {
    const response = await doFetch(`${baseUrl()}/call/${encodeURIComponent(toolId)}`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    })
    const text = await response.text().catch(() => "")
    let body: Record<string, unknown> | null = null
    try {
      const parsed = text ? (JSON.parse(text) as unknown) : null
      body = parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null
    } catch {
      body = null
    }
    const costMicro = readCostMicro(response, body)
    const empty = response.headers.get("x-treg-result-state") === "empty"
    const servedBy = response.headers.get("x-treg-served-by")
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        costMicro,
        empty,
        servedBy,
        body,
        error: text.slice(0, 500) || `treg answered ${response.status}`,
      }
    }
    return { ok: true, status: response.status, costMicro, empty, servedBy, body }
  } catch (error) {
    return {
      ok: false,
      status: 0,
      costMicro: 0,
      empty: false,
      servedBy: null,
      body: null,
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

/** The routed answer's `output` object, or an empty object. */
export function tregOutput(result: TregCallResult): Record<string, unknown> {
  const output = result.body?.output
  return output && typeof output === "object" && !Array.isArray(output)
    ? (output as Record<string, unknown>)
    : {}
}
