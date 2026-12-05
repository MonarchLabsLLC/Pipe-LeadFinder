import { describe, expect, it } from "vitest"
import {
  firecrawlChargeCredits,
  LeadSourceError,
  leadSourceLabel,
  normalizeLeadSources,
  searchEngineFor,
  sumFirecrawlCharges,
} from "./lead-sources"

describe("lead sources", () => {
  it("names the engines that are on", () => {
    expect(leadSourceLabel({ apify: true, firecrawl: true, treg: false })).toBe("Apify + Firecrawl")
    expect(leadSourceLabel({ apify: true, firecrawl: false, treg: false })).toBe("Apify")
    expect(leadSourceLabel({ apify: false, firecrawl: true, treg: false })).toBe("Firecrawl")
    expect(leadSourceLabel({ apify: true, firecrawl: true, treg: true })).toBe("Apify + Firecrawl + treg")
    expect(leadSourceLabel({ apify: false, firecrawl: false, treg: false })).toBe("No lead sources")
  })

  it("refuses to turn every engine off", () => {
    expect(() => normalizeLeadSources({ apify: false, firecrawl: false, treg: false })).toThrow(LeadSourceError)
    expect(normalizeLeadSources({ apify: false, firecrawl: true })).toEqual({
      apify: false,
      firecrawl: true,
      treg: true,
    })
    expect(normalizeLeadSources({ apify: false, firecrawl: false })).toEqual({
      apify: false,
      firecrawl: false,
      treg: true,
    })
  })

  it("runs people and domain search on treg only when Apify is off and treg is ready", () => {
    const off = { apify: false, firecrawl: true, treg: true }
    expect(searchEngineFor("PEOPLE", { ...off, apify: true }, true)).toBe("apify")
    expect(searchEngineFor("PEOPLE", off, true)).toBe("treg")
    expect(searchEngineFor("DOMAIN", off, true)).toBe("treg")
    expect(searchEngineFor("LOCAL", off, true)).toBeNull()
    expect(searchEngineFor("PEOPLE", off, false)).toBeNull()
    expect(searchEngineFor("PEOPLE", { ...off, treg: false }, true)).toBeNull()
  })

  it("counts each new Firecrawl result once", () => {
    const counts = sumFirecrawlCharges([
      { rawData: { firecrawlCharges: { websiteEmail: true, findings: true } } },
      { rawData: { firecrawlCharges: { workEmail: true } } },
      { rawData: null },
    ])
    expect(counts).toEqual({ websiteEmail: 1, findings: 1, workEmail: 1 })
    expect(firecrawlChargeCredits(counts)).toBe(10 + 30 + 25)
  })
})
