import { describe, expect, it, vi } from "vitest"
import { applyFirecrawlResearch, findingsFromMarkdown } from "./firecrawl-research"
import { LEAD_SOURCE_CREDITS } from "@/lib/lead-sources"

describe("Firecrawl lead research", () => {
  it("keeps a title and a sentence from a scraped page", () => {
    const findings = findingsFromMarkdown(
      "https://acme.com/about",
      "# Acme Nets\n\nAcme Nets builds repair software for independent marinas across the Gulf Coast.\n"
    )
    expect(findings.map((finding) => finding.code)).toEqual([
      "FIRECRAWL_PAGE_TITLE",
      "FIRECRAWL_PAGE_SUMMARY",
    ])
    expect(findings[0]?.sourceUrl).toBe("https://acme.com/about")
  })

  it("charges for a new website email and findings, and does not charge a miss", async () => {
    const scrape = vi.fn(async (url: string) => {
      if (url.endsWith("/contact")) return "Email the owner at dock@acme.com for slips."
      return "# Acme Nets\n\nAcme Nets builds repair software for independent marinas across the Gulf Coast.\n"
    })
    const workEmail = vi.fn(async () => null)
    const [lead] = await applyFirecrawlResearch(
      [{ companyName: "Acme Nets", companyWebsite: "https://acme.com" }],
      { scrape, workEmail }
    )
    expect(lead?.email).toBe("dock@acme.com")
    expect((lead?.rawData as { firecrawlCredits: number }).firecrawlCredits).toBe(
      LEAD_SOURCE_CREDITS.firecrawlWebsiteEmail + LEAD_SOURCE_CREDITS.firecrawlFindings
    )
    expect(workEmail).not.toHaveBeenCalled()
  })

  it("asks Firecrawl for a work email only when the site had none, and charges only when one is returned", async () => {
    const scrape = vi.fn(async () => "# Acme\n\nNo address is published on this page at all, just a description of the firm.\n")
    const workEmail = vi.fn(async () => "ada@acme.com")
    const [lead] = await applyFirecrawlResearch(
      [{ fullName: "Ada Lovelace", companyName: "Acme", companyWebsite: "acme.com", linkedinUrl: "https://www.linkedin.com/in/ada" }],
      { scrape, workEmail }
    )
    expect(workEmail).toHaveBeenCalledOnce()
    expect(lead?.email).toBe("ada@acme.com")
    const raw = lead?.rawData as { firecrawlCredits: number; workEmailSource: { via: string } }
    expect(raw.firecrawlCredits).toBe(
      LEAD_SOURCE_CREDITS.firecrawlFindings + LEAD_SOURCE_CREDITS.firecrawlWorkEmail
    )
    expect(raw.workEmailSource.via).toBe("firecrawl-alexandria")
  })

  it("does not replace an email Apify already found and does not charge a second email", async () => {
    const [lead] = await applyFirecrawlResearch(
      [{ email: "known@acme.com", companyWebsite: "https://acme.com", fullName: "Ada Lovelace", companyName: "Acme" }],
      {
        scrape: async () => "# Acme\n\nAcme publishes a long description of the product and the team behind it.\n",
        workEmail: async () => "other@acme.com",
      }
    )
    expect(lead?.email).toBe("known@acme.com")
    expect((lead?.rawData as { firecrawlCredits: number }).firecrawlCredits).toBe(
      LEAD_SOURCE_CREDITS.firecrawlFindings
    )
  })
})
