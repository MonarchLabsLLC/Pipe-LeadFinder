import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { encode } from "next-auth/jwt"
import { NextRequest } from "next/server"

const jar = vi.hoisted(() => new Map<string, string>())
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined) }),
}))
vi.mock("@/lib/prisma", () => ({ prisma: {} }))
import { proxy } from "@/proxy"
import { SCALE_WORKSPACE_APP_SLUG } from "./contract"
import { resolveWorkspaceScope } from "./guest"
import { sealWorkspaceSession, WORKSPACE_COOKIE_NAME } from "./session-cookie"

const SESSION = "__Secure-authjs.session-token"
const secret = "own-workspace-test-secret"
const visit = () =>
  sealWorkspaceSession({
    context: {
      version: 1,
      actor: { keycloakSubject: "visitor-sub", email: "visitor@example.com" },
      workspace: { id: "w1", displayName: "Team", type: "guest" },
      owner: { keycloakSubject: "owner-sub", displayName: "Owner", email: "owner@example.com" },
      membership: { role: "member", status: "active" },
      application: { slug: SCALE_WORKSPACE_APP_SLUG, capability: "general-member" },
      authorizationVersion: "0123456789abcdef01234567",
      expiresAt: "2030-01-01T00:00:00.000Z",
    } as never,
    ownerUserId: "owner",
    actorUserId: "visitor",
    actorKeycloakSubject: "visitor-sub",
    allowedApplications: [SCALE_WORKSPACE_APP_SLUG],
  })

async function open(path: string, user: string | null) {
  const cookie = [`${WORKSPACE_COOKIE_NAME}=${await visit()}`]
  if (user) cookie.push(`${SESSION}=${await encode({ secret, salt: SESSION, token: { id: user } as never })}`)
  return proxy(new NextRequest(`http://127.0.0.1:3020${path}`, { headers: { cookie: cookie.join("; ") } }))
}

describe("the member's own workspace", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_SECRET", secret)
    vi.stubEnv("AUTH_URL", "https://app.pipeleads.ai")
    vi.stubEnv("SCALE_TEAM_WORKSPACES_ENABLED", "true")
  })
  afterEach(() => { jar.clear(); vi.unstubAllEnvs() })

  it("ends the visit and stays on the public address", async () => {
    const response = await open("/lead-search/new-search?a=1&scale_workspace_personal=1", "visitor")
    expect(response.headers.get("location")).toBe("https://app.pipeleads.ai/lead-search/new-search?a=1")
    expect(response.headers.getSetCookie().join()).toContain(`${WORKSPACE_COOKIE_NAME}=;`)
  })

  it("never leaves the site", async () => {
    const response = await open("//evil.example/x?scale_workspace_personal=1", "visitor")
    expect(new URL(response.headers.get("location")!).origin).toBe("https://app.pipeleads.ai")
  })

  it("does nothing while team workspaces are off", async () => {
    vi.stubEnv("SCALE_TEAM_WORKSPACES_ENABLED", "false")
    expect((await open("/lead-search/new-search?scale_workspace_personal=1", "visitor")).headers.get("location")).toBeNull()
  })

  it("keeps owner-only calls closed for the visitor, and for nobody signed in", async () => {
    expect((await open("/api/settings", "visitor")).status).toBe(403)
    expect((await open("/api/settings", null)).status).toBe(403)
  })

  it("lets another member use their own account, never the visited one", async () => {
    expect((await open("/api/settings", "somebody-else")).headers.get("x-middleware-next")).toBe("1")
    jar.set(WORKSPACE_COOKIE_NAME, await visit())
    expect(await resolveWorkspaceScope({ user: { id: "somebody-else", email: "s@example.com" } })).toMatchObject({
      ok: true, isGuest: false, tenantUserId: "somebody-else",
    })
  })
})
