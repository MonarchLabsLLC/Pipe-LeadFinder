/**
 * Firecrawl research on leads Apify already found. It does not repeat the
 * Apify search. It fills a missing website email, a missing work email, and a
 * few sourced facts about the company.
 *
 * Work email uses Firecrawl Alexandria (provider "apollo"), billed to
 * FIRECRAWL_API_KEY. We do not hold an Apollo API key. Apollo's own API is a
 * different product. If Alexandria is not enabled on our Firecrawl team, the
 * call fails closed and the lead is not charged.
 */
import Firecrawl from "@mendable/firecrawl-js"
import { extractEmailsFromText, extractPrimaryEmail } from "@/lib/contact-info"
import { normalizeWebsiteUrl } from "@/lib/website-email-discovery"
import { LEAD_SOURCE_CREDITS } from "@/lib/lead-sources"

const MAX_LEADS = 10
const PAGE_PATHS = ["", "/about", "/contact"]

export type ResearchFinding = {
  code: string
  label: string
  detail: string
  sourceUrl: string
}

type ResearchLead = Record<string, unknown>

export type ResearchDeps = {
  scrape: (url: string) => Promise<string | null>
  workEmail: (lead: ResearchLead) => Promise<string | null>
}

export function findingsFromMarkdown(url: string, markdown: string): ResearchFinding[] {
  const text = markdown.replace(/\r/g, "").trim()
  if (!text) return []
  const findings: ResearchFinding[] = []
  const title = text.match(/^#\s+(.+)$/m)?.[1]?.trim()
  if (title) {
    findings.push({
      code: "FIRECRAWL_PAGE_TITLE",
      label: "Page title",
      detail: title.slice(0, 180),
      sourceUrl: url,
    })
  }
  const paragraph = text
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 40 && !line.startsWith("#") && !line.startsWith("!"))
  if (paragraph) {
    findings.push({
      code: "FIRECRAWL_PAGE_SUMMARY",
      label: "From their site",
      detail: paragraph.slice(0, 280),
      sourceUrl: url,
    })
  }
  return findings
}

function asText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

function rawRecord(lead: ResearchLead): Record<string, unknown> {
  const raw = lead.rawData
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? { ...(raw as Record<string, unknown>) }
    : {}
}

function domainFromWebsite(website: unknown): string | undefined {
  const origin = normalizeWebsiteUrl(website)
  if (!origin) return undefined
  try {
    return new URL(origin).hostname.replace(/^www\./, "")
  } catch {
    return undefined
  }
}

async function scrapeSite(website: unknown, scrape: ResearchDeps["scrape"]) {
  const origin = normalizeWebsiteUrl(website)
  if (!origin) return { email: undefined as string | undefined, findings: [] as ResearchFinding[], pages: 0 }
  const findings: ResearchFinding[] = []
  let email: string | undefined
  let pages = 0
  for (const path of PAGE_PATHS) {
    const url = `${origin}${path}`
    const markdown = await scrape(url)
    if (!markdown) continue
    pages += 1
    if (!email) email = extractEmailsFromText(markdown, new URL(origin).hostname)[0]
    if (findings.length < 2) findings.push(...findingsFromMarkdown(url, markdown).slice(0, 2 - findings.length))
    if (email && findings.length >= 2) break
  }
  return { email, findings, pages }
}

/**
 * Research up to 10 leads. Credits are attached on rawData.firecrawlCredits
 * and are owed only when something new was kept.
 */
export async function applyFirecrawlResearch(
  leads: ResearchLead[],
  deps: ResearchDeps
): Promise<ResearchLead[]> {
  const next: ResearchLead[] = []
  let researched = 0
  for (const lead of leads) {
    if (researched >= MAX_LEADS) {
      next.push(lead)
      continue
    }
    const website = lead.companyWebsite
    const hasWebsite = Boolean(normalizeWebsiteUrl(website))
    const hasIdentity = Boolean(asText(lead.linkedinUrl) || (asText(lead.fullName) && asText(lead.companyName)))
    if (!hasWebsite && !hasIdentity) {
      next.push(lead)
      continue
    }
    researched += 1
    let credits = 0
    const raw = rawRecord(lead)
    let email = asText(lead.email)
    const emailExisted = Boolean(email)

    if (hasWebsite) {
      const site = await scrapeSite(website, deps.scrape)
      if (!email && site.email) {
        email = site.email
        credits += LEAD_SOURCE_CREDITS.firecrawlWebsiteEmail
        raw.websiteEmailSource = { website, email: site.email, via: "firecrawl" }
      }
      if (site.findings.length && !Array.isArray(raw.firecrawlFindings)) {
        raw.firecrawlFindings = site.findings
        credits += LEAD_SOURCE_CREDITS.firecrawlFindings
      }
    }

    if (!email && hasIdentity) {
      const found = await deps.workEmail(lead)
      if (found) {
        email = found
        credits += emailExisted ? 0 : LEAD_SOURCE_CREDITS.firecrawlWorkEmail
        raw.workEmailSource = { via: "firecrawl-alexandria", email: found }
      }
    }

    if (credits > 0) {
      raw.firecrawlCredits = credits
      raw.firecrawlCharges = {
        websiteEmail: Boolean(raw.websiteEmailSource),
        findings: Array.isArray(raw.firecrawlFindings),
        workEmail: Boolean(raw.workEmailSource),
      }
    }
    next.push({
      ...lead,
      ...(email ? { email } : {}),
      ...(Object.keys(raw).length ? { rawData: raw } : {}),
    })
  }
  return next
}

function getFirecrawl(): Firecrawl | null {
  const apiKey = process.env.FIRECRAWL_API_KEY
  if (!apiKey) return null
  return new Firecrawl({ apiKey })
}

export async function scrapeWithFirecrawl(url: string): Promise<string | null> {
  const app = getFirecrawl()
  if (!app) return null
  try {
    const result = await app.scrape(url, { formats: ["markdown"] })
    const markdown = result.markdown?.trim()
    return markdown || null
  } catch (error) {
    console.error("[Firecrawl] Page scrape failed:", (error as Error).message)
    return null
  }
}

/**
 * One work-email lookup through Firecrawl. No Apollo key is read or sent.
 * A non-2xx, a missing provider, or a body with no email returns null.
 */
export async function lookupWorkEmail(lead: ResearchLead): Promise<string | null> {
  const apiKey = process.env.FIRECRAWL_API_KEY
  if (!apiKey) return null
  const domain = domainFromWebsite(lead.companyWebsite)
  const fullName = asText(lead.fullName)
  const [firstName, ...rest] = (fullName ?? "").split(/\s+/)
  const options: Record<string, string> = {}
  const linkedin = asText(lead.linkedinUrl)
  if (linkedin) options.linkedin_url = linkedin
  if (firstName) options.first_name = firstName
  if (rest.length) options.last_name = rest.join(" ")
  const company = asText(lead.companyName)
  if (company) options.organization_name = company
  if (domain) options.domain = domain
  if (!options.linkedin_url && !(options.first_name && (options.domain || options.organization_name))) {
    return null
  }

  try {
    const response = await fetch("https://api.firecrawl.dev/v2/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        alexandria: {
          provider: "apollo",
          capability: "people/match",
          options,
        },
      }),
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) return null
    const body = (await response.json()) as unknown
    if (!body || typeof body !== "object") return null
    return extractPrimaryEmail(body as Record<string, unknown>)
  } catch (error) {
    console.error("[Firecrawl] Work email lookup failed:", (error as Error).message)
    return null
  }
}

export function productionResearchDeps(): ResearchDeps {
  return { scrape: scrapeWithFirecrawl, workEmail: lookupWorkEmail }
}
