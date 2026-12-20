import { getToken } from "next-auth/jwt"
import { NextResponse, type NextRequest } from "next/server"
import { isScaleTeamWorkspacesEnabled } from "./hub"
import {
  WORKSPACE_COOKIE_NAME,
  WORKSPACE_PERSONAL_PARAM,
  type SealedWorkspaceSession,
} from "./session-cookie"

/**
 * `next start` receives the local listener URL when it sits behind the
 * production reverse proxy. Workspace redirects must stay on the configured
 * public application origin, rather than exposing that listener to members.
 */
export function workspacePublicOrigin(req: NextRequest) {
  const configuredOrigin = process.env.AUTH_URL || process.env.NEXTAUTH_URL
  if (configuredOrigin) {
    try {
      return new URL(configuredOrigin).origin
    } catch {
      // Keep local development and an accidentally malformed optional setting
      // usable by falling back to the request URL.
    }
  }
  return req.nextUrl.origin
}

/**
 * The member opened their own workspace in ScalePlus: end the guest visit and
 * open the same page. The parameter leaves the address, so a reload cannot end
 * a later visit.
 */
export function endVisitForPersonalLaunch(req: NextRequest): NextResponse | null {
  if (
    !isScaleTeamWorkspacesEnabled() ||
    req.method !== "GET" ||
    req.nextUrl.pathname.startsWith("/api") ||
    req.nextUrl.searchParams.get(WORKSPACE_PERSONAL_PARAM) !== "1"
  ) {
    return null
  }
  const target = new URL(workspacePublicOrigin(req))
  target.pathname = req.nextUrl.pathname
  target.search = req.nextUrl.search
  target.searchParams.delete(WORKSPACE_PERSONAL_PARAM)
  const response = NextResponse.redirect(target)
  response.cookies.delete(WORKSPACE_COOKIE_NAME)
  response.headers.set("Cache-Control", "private, no-store")
  return response
}

/**
 * A visit belongs to one member. True only when a DIFFERENT member is signed
 * in on this browser now. An absent or unreadable session is not an answer.
 */
export async function isVisitOfAnotherMember(
  req: NextRequest,
  sealed: SealedWorkspaceSession
): Promise<boolean> {
  const secureCookie = Boolean(
    req.cookies
      .getAll()
      .some(({ name }) => name.startsWith("__Secure-authjs.session-token"))
  )
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    secureCookie,
  }).catch(() => null)
  return typeof token?.id === "string" && token.id !== sealed.actorUserId
}
