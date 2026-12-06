import { createHash } from "node:crypto"

const supported = ["en", "fr-FR", "es-ES", "de-DE", "it-IT"] as const
export type AccountLanguage = (typeof supported)[number]
const ttl = 60_000
const limit = 1000
const byToken = new Map<string, { expiresAt: number; result: Promise<AccountLanguage | undefined> }>()

async function requestLanguage(token: string): Promise<AccountLanguage | undefined> {
  try {
    const endpoint = new URL(
      "/api/cross-app/preferences",
      process.env.SCALEPLUS_DASHBOARD_URL || "https://app.scaleplus.gg",
    )
    if (endpoint.protocol !== "https:") return undefined
    const response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(1500),
    })
    if (!response.ok) return undefined
    const payload = await response.json()
    return supported.find((language) => language === payload?.uiLocale)
  } catch {
    return undefined
  }
}

export function getAccountLanguage(token?: string) {
  if (process.env.SCALE_SHARED_PREFERENCES_ENABLED !== "true" || !token) return undefined
  const key = createHash("sha256").update(token).digest("hex")
  const now = Date.now()
  const cached = byToken.get(key)
  if (cached && cached.expiresAt > now) return cached.result
  byToken.delete(key)
  if (byToken.size >= limit) {
    const oldest = byToken.keys().next().value
    if (oldest) byToken.delete(oldest)
  }
  const result = requestLanguage(token)
  byToken.set(key, { expiresAt: now + ttl, result })
  return result
}
