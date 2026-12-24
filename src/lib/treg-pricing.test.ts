import { describe, expect, it } from "vitest"
import {
  isTregSearchLead,
  splitCostMicro,
  sumTregCostMicro,
  totalTregCostMicro,
  tregDisplayCredits,
  tregMultiplier,
} from "./treg-pricing"

describe("treg pricing", () => {
  it("doubles treg's cost by default", () => {
    expect(tregMultiplier({} as NodeJS.ProcessEnv)).toBe(2)
    expect(tregMultiplier({ TREG_PRICE_MULTIPLIER: "3" } as unknown as NodeJS.ProcessEnv)).toBe(3)
    expect(tregMultiplier({ TREG_PRICE_MULTIPLIER: "nope" } as unknown as NodeJS.ProcessEnv)).toBe(2)
  })

  it("turns micro-USD into display credits at 200 credits per USD, rounded up to a tenth", () => {
    // $0.005 x 2 = $0.01 = 2 credits
    expect(tregDisplayCredits(5_000, 2)).toBe(2)
    // $0.002 x 2 = $0.004 = 0.8 credits
    expect(tregDisplayCredits(2_000, 2)).toBe(0.8)
    // $0.00095 x 2 = $0.0019 = 0.38 credits, rounded up to 0.4
    expect(tregDisplayCredits(950, 2)).toBe(0.4)
    // A tiny cost still costs the minimum, never zero.
    expect(tregDisplayCredits(1, 2)).toBe(0.1)
    expect(tregDisplayCredits(0, 2)).toBe(0)
    expect(tregDisplayCredits(-5, 2)).toBe(0)
  })

  it("splits one call's cost across its leads without losing a micro-dollar", () => {
    expect(splitCostMicro(2_000, 3)).toEqual([667, 667, 666])
    expect(splitCostMicro(2_000, 0)).toEqual([])
    expect(splitCostMicro(5, 2).reduce((a, b) => a + b, 0)).toBe(5)
  })

  it("sums the treg cost carried by saved leads", () => {
    const totals = sumTregCostMicro([
      { rawData: { tregSearch: true, tregCharges: { search: 667, email: 1_000 } } },
      { rawData: { tregCharges: { phone: 3_000 } } },
      { rawData: { firecrawlCharges: { workEmail: true } } },
      { rawData: null },
      null,
    ])
    expect(totals).toEqual({ search: 667, email: 1_000, phone: 3_000 })
    expect(totalTregCostMicro(totals)).toBe(4_667)
  })

  it("knows which leads a treg search produced", () => {
    expect(isTregSearchLead({ rawData: { tregSearch: true } })).toBe(true)
    expect(isTregSearchLead({ rawData: { tregCharges: { email: 1 } } })).toBe(false)
    expect(isTregSearchLead({ rawData: [] })).toBe(false)
  })
})
