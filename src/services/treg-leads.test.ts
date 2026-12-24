import { afterEach, describe, expect, it, vi } from "vitest"
import {
  applyTregEmailFind,
  buildTregPeopleSearchBody,
  executeTregPeopleSearch,
  findTregPhone,
  normalizeTregPerson,
  tregDomain,
  tregIdentity,
  type TregCaller,
} from "./treg-leads"
import { callTreg, type TregCallResult } from "./treg-client"

function result(body: Record<string, unknown> | null, extra: Partial<TregCallResult> = {}): TregCallResult {
  return { ok: true, status: 200, costMicro: 0, empty: false, servedBy: "test", body, ...extra }
}

describe("treg people search", () => {
  it("builds a plain-English people query from the search form", () => {
    expect(
      buildTregPeopleSearchBody(
        "PEOPLE",
        {
          description: "SaaS founders",
          managementLevel: "owner",
          location: "Austin, Texas",
          jobTitle: "CEO",
          companyNameOrDomain: "https://www.acme.io/about",
          skills: "email marketing, funnels",
        },
        20
      )
    ).toEqual({
      q: "SaaS founders, owner or founder",
      limit: 20,
      title: "CEO",
      company_domain: "acme.io",
      location: "Austin, Texas",
      keywords: ["email marketing", "funnels"],
    })
  })

  it("searches a company's people for a domain search", () => {
    expect(buildTregPeopleSearchBody("DOMAIN", { companyNameOrWebsite: "stripe.com" }, 10)).toEqual({
      company_domain: "stripe.com",
      limit: 10,
    })
    expect(buildTregPeopleSearchBody("DOMAIN", { companyNameOrWebsite: "Acme Corp" }, 5)).toEqual({
      q: "people who work at Acme Corp",
      limit: 5,
    })
  })

  it("turns a treg row into a Lead Finder lead", () => {
    const lead = normalizeTregPerson({
      name: "Debbie Soon",
      profile_url: "https://www.linkedin.com/in/debsoon",
      title: "Head of Marketing",
      company: "Stripe",
      company_domain: "stripe.com",
      location: "New York, NY, US",
      summary: "Head of Marketing at Privy",
    })
    expect(lead).toMatchObject({
      sourceType: "PEOPLE",
      fullName: "Debbie Soon",
      firstName: "Debbie",
      lastName: "Soon",
      title: "Head of Marketing",
      linkedinUrl: "https://www.linkedin.com/in/debsoon",
      companyName: "Stripe",
      companyWebsite: "https://stripe.com",
      city: "New York",
      state: "NY",
      country: "US",
      email: null,
    })
    expect((lead?.rawData as Record<string, unknown>).tregSearch).toBe(true)
    expect(normalizeTregPerson({ title: "No name or profile" })).toBeNull()
  })

  it("splits the search cost across the leads it returned", async () => {
    const call = vi.fn<TregCaller>().mockResolvedValue(
      result(
        {
          output: {
            people: [
              { name: "A One", profile_url: "https://linkedin.com/in/a" },
              { name: "B Two", profile_url: "https://linkedin.com/in/b" },
            ],
          },
        },
        { costMicro: 2_001 }
      )
    )
    const outcome = await executeTregPeopleSearch("PEOPLE", { description: "x" }, 10, {
      customer: "user-1",
      idempotencyKey: "job:search",
      call,
    })
    expect(call).toHaveBeenCalledWith(
      "treg.people.search",
      { q: "x", limit: 10 },
      expect.objectContaining({ customer: "user-1", feature: "people-search", idempotencyKey: "job:search" })
    )
    const charges = outcome.leads.map((lead) => (lead.rawData as { tregCharges: { search: number } }).tregCharges.search)
    expect(charges).toEqual([1_001, 1_000])
  })

  it("reports a failed search without leads", async () => {
    const call = vi.fn<TregCaller>().mockResolvedValue(
      result(null, { ok: false, status: 402, error: "insufficient_balance" })
    )
    const outcome = await executeTregPeopleSearch("PEOPLE", { description: "x" }, 10, { call })
    expect(outcome.leads).toEqual([])
    expect(outcome.error).toBe("insufficient_balance")
  })
})

describe("treg email and phone find", () => {
  it("needs a LinkedIn profile, or a name and a company domain", () => {
    expect(tregIdentity({ linkedinUrl: "https://www.linkedin.com/in/x" })).toEqual({
      linkedin_url: "https://www.linkedin.com/in/x",
    })
    expect(tregIdentity({ fullName: "Ann Lee", companyWebsite: "https://www.acme.io" })).toEqual({
      full_name: "Ann Lee",
      domain: "acme.io",
    })
    expect(tregIdentity({ fullName: "Ann Lee" })).toBeNull()
    expect(tregIdentity({ linkedinUrl: "https://www.linkedin.com/company/acme" })).toBeNull()
    expect(tregIdentity({ email: "ann@acme.io" }, true)).toEqual({ email: "ann@acme.io" })
  })

  it("reads a domain from a URL, a bare domain, or an email", () => {
    expect(tregDomain("https://www.acme.io/contact")).toBe("acme.io")
    expect(tregDomain("acme.io")).toBe("acme.io")
    expect(tregDomain("ann@acme.io")).toBe("acme.io")
    expect(tregDomain("Acme Corp")).toBeUndefined()
  })

  it("fills only missing emails, keeps the cost on the lead, and stops at the cap", async () => {
    const call = vi.fn<TregCaller>().mockResolvedValue(
      result({ output: { email: "ann@acme.io" } }, { costMicro: 1_200 })
    )
    const leads = await applyTregEmailFind(
      [
        { fullName: "Has Email", email: "x@y.co", companyWebsite: "y.co" },
        { fullName: "Ann Lee", companyWebsite: "acme.io" },
        { fullName: "No Domain" },
        { fullName: "Bo Kim", companyWebsite: "acme.io" },
      ],
      { call, max: 1, keyPrefix: "job" }
    )
    expect(call).toHaveBeenCalledTimes(1)
    expect(leads[0].email).toBe("x@y.co")
    expect(leads[1].email).toBe("ann@acme.io")
    expect((leads[1].rawData as { tregCharges: { email: number } }).tregCharges.email).toBe(1_200)
    expect(leads[3].email).toBeUndefined()
  })

  it("runs lookups side by side on the Flash route and keeps the lead order", async () => {
    let active = 0
    let peak = 0
    const call = vi.fn<TregCaller>().mockImplementation(async (_tool, payload) => {
      active += 1
      peak = Math.max(peak, active)
      await new Promise((resolve) => setTimeout(resolve, payload.full_name === "P0" ? 20 : 2))
      active -= 1
      return result({ output: { email: `${payload.full_name}@acme.io` } }, { costMicro: 1_000 })
    })
    const leads = await applyTregEmailFind(
      Array.from({ length: 12 }, (_, i) => ({ fullName: `P${i}`, companyWebsite: "acme.io" })),
      { call, max: 12 }
    )
    expect(leads.map((lead) => lead.email)).toEqual(Array.from({ length: 12 }, (_, i) => `P${i}@acme.io`))
    expect(peak).toBe(5)
    expect(call.mock.calls.every(([, , options]) => options.flash === true)).toBe(true)
  })

  it("treats an empty or pending answer as a miss", async () => {
    const empty = vi.fn<TregCaller>().mockResolvedValue(result({ output: { phone: null } }, { empty: true, costMicro: 0 }))
    expect((await findTregPhone({ linkedinUrl: "https://linkedin.com/in/a" }, { call: empty })).value).toBeNull()
    const pending = vi.fn<TregCaller>().mockResolvedValue(
      result({ output: { phone: "+1555" }, _treg: { outcome: "pending" } }, { status: 202 })
    )
    expect((await findTregPhone({ linkedinUrl: "https://linkedin.com/in/a" }, { call: pending })).value).toBeNull()
  })
})

describe("treg client", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("sends the key, the customer tag and a cost cap, and reads the charge", async () => {
    vi.stubEnv("TREG_API_KEY", "test-key")
    vi.stubEnv("TREG_MAX_COST_PER_CALL_USD", "0.1")
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ output: { email: "a@b.co" } }), {
        status: 200,
        headers: { "x-treg-cost-micro": "950", "x-treg-served-by": "icypeas" },
      })
    )
    const answer = await callTreg("treg.people.email.find", { linkedin_url: "u" }, {
      customer: "user 1",
      feature: "email-find",
      idempotencyKey: "k1",
      flash: true,
      fetchImpl,
    })
    expect(answer).toMatchObject({ ok: true, costMicro: 950, servedBy: "icypeas", empty: false })
    const [url, init] = fetchImpl.mock.calls[0]
    expect(url).toBe("https://treg.to/call/treg.people.email.find")
    const headers = init?.headers as Record<string, string>
    expect(headers["X-Treg-Token"]).toBe("test-key")
    expect(headers["X-Treg-Meta"]).toBe("customer=user_1, feature=email-find, app=pipeleads-leadfinder")
    expect(headers["X-Treg-Route-Max-Cost"]).toBe("0.1")
    expect(headers["Idempotency-Key"]).toBe("k1")
    expect(headers["X-Treg-Route"]).toBe("flash")
  })

  it("bills a replayed answer at its first charge", async () => {
    vi.stubEnv("TREG_API_KEY", "test-key")
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("{}", {
        status: 200,
        headers: {
          "x-treg-cost-micro": "0",
          "x-treg-idempotent-replay": "true",
          "x-treg-original-cost-micro": "2000",
        },
      })
    )
    const answer = await callTreg("treg.people.search", {}, { feature: "people-search", fetchImpl })
    expect(answer.costMicro).toBe(2_000)
  })

  it("refuses to run without a key", async () => {
    vi.stubEnv("TREG_API_KEY", "")
    await expect(callTreg("treg.people.search", {}, { feature: "x" })).rejects.toThrow("TREG_API_KEY")
  })
})
