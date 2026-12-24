import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { GET } from "../route"

const dependencies = vi.hoisted(() => ({
  auth: vi.fn(),
  verifyKeycloakToken: vi.fn(),
  getAccountLanguage: vi.fn(),
}))
vi.mock("@/auth", () => ({auth: dependencies.auth}))
vi.mock("@/lib/keycloak-verify", () => ({verifyKeycloakToken: dependencies.verifyKeycloakToken}))
vi.mock("@/lib/localization/account-language", () => ({getAccountLanguage: dependencies.getAccountLanguage}))

function request() {
  return new Request("https://app.pipeleads.ai/api/account/language", {headers: {Authorization: "Bearer fixture"}})
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv("SCALE_SHARED_PREFERENCES_ENABLED", "true")
  dependencies.auth.mockResolvedValue({user: {email: "MEMBER@example.invalid"}, authProvider: "keycloak"})
  dependencies.verifyKeycloakToken.mockResolvedValue({email: "member@example.invalid"})
})
afterEach(() => vi.unstubAllEnvs())

describe("member language refresh", () => {
  it("returns the matching verified member's uncached preference", async () => {
    dependencies.getAccountLanguage.mockResolvedValue("fr-FR")
    const result = await GET(request())
    expect(result.headers.get("cache-control")).toBe("private, no-store")
    expect(await result.json()).toEqual({uiLocale: "fr-FR"})
    expect(dependencies.getAccountLanguage).toHaveBeenCalledWith("fixture")
  })
  it("retains the existing language when there is no central result", async () => {
    expect((await GET(request())).status).toBe(204)
  })
  it("skips all network and authentication work when disabled", async () => {
    vi.stubEnv("SCALE_SHARED_PREFERENCES_ENABLED", "false")
    expect((await GET(request())).status).toBe(204)
    expect(dependencies.auth).not.toHaveBeenCalled()
  })
  it("rejects a different signed-in account without resolving preferences", async () => {
    dependencies.verifyKeycloakToken.mockResolvedValue({email: "different@example.invalid"})
    expect((await GET(request())).status).toBe(403)
    expect(dependencies.getAccountLanguage).not.toHaveBeenCalled()
  })
  it("requires a verified bearer and an existing Keycloak session", async () => {
    expect((await GET(new Request("https://app.pipeleads.ai/api/account/language"))).status).toBe(401)
    dependencies.auth.mockResolvedValue(null)
    expect((await GET(request())).status).toBe(401)
    expect(dependencies.verifyKeycloakToken).not.toHaveBeenCalled()
  })
})
