import { auth } from "@/auth"
import { getAccountLanguage } from "@/lib/localization/account-language"
import { verifyKeycloakToken } from "@/lib/keycloak-verify"

const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" }

export async function GET(request: Request) {
  if (process.env.SCALE_SHARED_PREFERENCES_ENABLED !== "true") return new Response(null, { status: 204, headers })
  const session = await auth()
  const email = session?.user?.email?.toLowerCase()
  const token = /^Bearer (\S+)$/i.exec(request.headers.get("Authorization") ?? "")?.[1]
  if (!email || session?.authProvider !== "keycloak" || !token) return new Response(null, {status: 401, headers})
  try {
    const claims = await verifyKeycloakToken(token)
    if (!claims.email || claims.email.toLowerCase() !== email) return new Response(null, {status: 403, headers})
    const uiLocale = await getAccountLanguage(token)
    return uiLocale ? Response.json({uiLocale}, {headers}) : new Response(null, {status: 204, headers})
  } catch {
    return new Response(null, {status: 401, headers})
  }
}
