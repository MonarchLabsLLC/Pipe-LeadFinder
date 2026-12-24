import { NextRequest } from "next/server"
import { describe, expect, it, vi } from "vitest"
import { GET } from "../route"

vi.mock("@/auth", () => ({auth: async () => ({user: {id: "fixture"}})}))
vi.mock("@/lib/scale-workspace/guest", () => ({resolveWorkspaceScope: async () => ({ok: true, tenantUserId: "fixture"})}))
vi.mock("@/lib/prisma", () => ({prisma: {
  leadList: {findFirst: async () => ({name: "QA"})},
  leadListEntry: {findMany: async () => [{lead: {fullName: "Customer Ω", companyName: "Company Ω"}, labels: [{label: {name: "Own Ω"}}]}]},
}}))

describe("first-party CSV display headers", () => {
  it.each([["", "Full Name"], ["fr-FR", "Nom complet"], ["es-ES", "Nombre completo"], ["de-DE", "Vollständiger Name"], ["it-IT", "Nome completo"]])("keeps customer values with %s", async (locale, name) => {
    const response = await GET(new NextRequest("https://app.pipeleads.ai/api/lists/fixture/export?lang=" + locale), {params: Promise.resolve({id: "fixture"})})
    const [titles, row] = (await response.text()).split("\r\n")
    expect(titles.split(",")).toHaveLength(22)
    expect(titles.split(",")[0]).toBe(name)
    expect(row.split(",")[0]).toBe("Customer Ω")
    expect(row.split(",")[8]).toBe("Company Ω")
    expect(row.split(",")[20]).toBe("Own Ω")
  })
})
