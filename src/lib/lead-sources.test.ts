import { describe, expect, it } from "vitest"
import {
  firecrawlChargeCredits,
  LeadSourceError,
  leadSourceLabel,
  normalizeLeadSources,
  sumFirecrawlCharges,
} from "./lead-sources"

describe("lead sources", () => {
  it("names the engines that are on", () => {
    expect(leadSourceLabel({ apify: true, firecrawl: true })).toBe("Apify + Firecrawl")
    expect(leadSourceLabel({ apify: true, firecrawl: false })).toBe("Apify")
    expect(leadSourceLabel({ apify: false, firecrawl: true })).toBe("Firecrawl")
  })

  it("refuses to turn both engines off", () => {
    expect(() => normalizeLeadSources({ apify: false, firecrawl: false })).toThrow(LeadSourceError)
    expect(normalizeLeadSources({ apify: false, firecrawl: true })).toEqual({
      apify: false,
      firecrawl: true,
    })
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
