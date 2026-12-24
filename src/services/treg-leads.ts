/**
 * Lead Finder on treg: people search, work email find, and phone find.
 *
 * - People search (treg.people.search) runs a plain-English description, a
 *   job title, or a company domain across treg's people-search providers.
 * - Email find (treg.people.email.find) fills a missing work email. treg tries
 *   its email providers in turn until one finds the address.
 * - Phone find (treg.people.phone.find) fills a missing phone.
 *
 * Every lead treg pays for carries its share of the cost on
 * rawData.tregCharges (micro-USD). Billing (src/lib/treg-pricing.ts) charges
 * the customer that cost times TREG_PRICE_MULTIPLIER, only for kept results.
 */
import { extractPrimaryEmail } from "@/lib/contact-info"
import { normalizeWebsiteUrl } from "@/lib/website-email-discovery"
import { splitCostMicro, type TregLeadCharges } from "@/lib/treg-pricing"
import {
  callTreg,
  tregOutput,
  type TregCallOptions,
  type TregCallResult,
} from "@/services/treg-client"

type LeadRecord = Record<string, unknown>

export type TregCaller = (
  toolId: string,
  payload: Record<string, unknown>,
  options: TregCallOptions
) => Promise<TregCallResult>

/** Most leads looked up for a missing email in one search. */
export function tregMaxEmailLookups(env: NodeJS.ProcessEnv = process.env): number {
  const parsed = Number(env.TREG_MAX_EMAIL_LOOKUPS_PER_SEARCH)
  return Number.isFinite(parsed) && parsed >= 0 ? Math.trunc(parsed) : 25
}

function asText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

function rawRecord(lead: LeadRecord): Record<string, unknown> {
  const raw = lead.rawData
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? { ...(raw as Record<string, unknown>) }
    : {}
}

function addCharge(raw: Record<string, unknown>, kind: keyof TregLeadCharges, costMicro: number) {
  const current = raw.tregCharges && typeof raw.tregCharges === "object" && !Array.isArray(raw.tregCharges)
    ? { ...(raw.tregCharges as TregLeadCharges) }
    : {}
  current[kind] = (Number(current[kind]) || 0) + Math.max(0, Math.round(costMicro))
  raw.tregCharges = current
}

/** "stripe.com" from a URL, a bare domain, or an email. */
export function tregDomain(value: unknown): string | undefined {
  const raw = asText(value)
  if (!raw) return undefined
  const fromEmail = raw.match(/@([a-z0-9.-]+\.[a-z]{2,})$/i)?.[1]
  if (fromEmail) return fromEmail.toLowerCase()
  const origin = normalizeWebsiteUrl(raw)
  if (origin) {
    try {
      return new URL(origin).hostname.replace(/^www\./, "").toLowerCase()
    } catch {
      return undefined
    }
  }
  const bare = raw.replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0].toLowerCase()
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(bare) ? bare : undefined
}

function isLinkedInProfile(value: unknown): value is string {
  return typeof value === "string" && /linkedin\.com\/in\//i.test(value)
}

// ---------------------------------------------------------------------------
// People search
// ---------------------------------------------------------------------------

const SENIORITY_WORDS: Record<string, string> = {
  entry: "entry-level",
  senior: "senior",
  manager: "manager",
  director: "director",
  vp: "VP",
  "c-level": "C-level executive",
  owner: "owner or founder",
}

/** The treg.people.search body for a Lead Finder PEOPLE or DOMAIN search. */
export function buildTregPeopleSearchBody(
  type: "PEOPLE" | "DOMAIN",
  params: Record<string, unknown>,
  limit: number
): Record<string, unknown> {
  if (type === "DOMAIN") {
    const input = params.companyNameOrWebsite ?? params.domain
    const domain = tregDomain(input)
    if (domain) return { company_domain: domain, limit }
    return { q: `people who work at ${asText(input) ?? "the company"}`, limit }
  }

  const company = asText(params.companyNameOrDomain)
  const companyDomain = company && !/linkedin\.com\//i.test(company) ? tregDomain(company) : undefined
  const level = asText(params.managementLevel)
  const parts = [
    asText(params.description),
    level ? SENIORITY_WORDS[level] : undefined,
    asText(params.department) ? `in ${asText(params.department)}` : undefined,
    asText(params.industry) && !/^\d+(?:,\d+)*$/.test(String(params.industry))
      ? `in the ${asText(params.industry)} industry`
      : undefined,
    asText(params.employeeCount) ? `at companies with ${asText(params.employeeCount)} employees` : undefined,
    company && !companyDomain && !/linkedin\.com\//i.test(company) ? `at ${company}` : undefined,
    asText(params.school) ? `who studied at ${asText(params.school)}` : undefined,
  ].filter(Boolean)

  const body: Record<string, unknown> = { q: parts.join(", ").slice(0, 500), limit }
  const title = asText(params.jobTitle)
  if (title) body.title = title
  if (companyDomain) body.company_domain = companyDomain
  const location = asText(params.location)
  if (location) body.location = location
  const skills = asText(params.skills)
  if (skills) {
    body.keywords = skills.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 10)
  }
  return body
}

function splitName(fullName: string | undefined): { firstName: string | null; lastName: string | null } {
  if (!fullName) return { firstName: null, lastName: null }
  const [first, ...rest] = fullName.split(/\s+/)
  return { firstName: first || null, lastName: rest.length ? rest.join(" ") : null }
}

function splitLocation(location: string | undefined) {
  if (!location) return { city: null, state: null, country: null }
  const parts = location.split(",").map((part) => part.trim()).filter(Boolean)
  if (parts.length >= 3) return { city: parts[0], state: parts[1], country: parts[parts.length - 1] }
  if (parts.length === 2) return { city: parts[0], state: null, country: parts[1] }
  return { city: null, state: null, country: parts[0] ?? null }
}

/** One treg people row as a Lead Finder PEOPLE lead. */
export function normalizeTregPerson(row: Record<string, unknown>): LeadRecord | null {
  const fullName =
    asText(row.name) ||
    asText(row.full_name) ||
    [asText(row.first_name), asText(row.last_name)].filter(Boolean).join(" ") ||
    undefined
  const profileUrl = asText(row.profile_url) || asText(row.linkedin_url) || asText(row.url)
  if (!fullName && !profileUrl) return null
  const names = splitName(fullName)
  const location = asText(row.location)
  const place = splitLocation(location)
  const domain = tregDomain(row.company_domain) || tregDomain(row.company_website)
  const email = asText(row.email) || extractPrimaryEmail(row) || null
  return {
    sourceType: "PEOPLE",
    fullName: fullName ?? null,
    firstName: asText(row.first_name) ?? names.firstName,
    lastName: asText(row.last_name) ?? names.lastName,
    title: asText(row.title) ?? asText(row.headline) ?? null,
    headline: asText(row.headline) ?? asText(row.summary)?.slice(0, 300) ?? null,
    email,
    phone: asText(row.phone) ?? null,
    location: location ?? null,
    ...place,
    linkedinUrl: isLinkedInProfile(profileUrl) ? profileUrl : null,
    companyName: asText(row.company) ?? asText(row.company_name) ?? null,
    companyWebsite: domain ? `https://${domain}` : null,
    companyLinkedin: asText(row.company_linkedin_url) ?? null,
    companyIndustry: asText(row.industry) ?? null,
    avatarUrl: asText(row.photo_url) ?? asText(row.avatar_url) ?? null,
    rawData: { ...row, tregSearch: true },
  }
}

export type TregSearchOutcome = {
  leads: LeadRecord[]
  costMicro: number
  servedBy: string | null
  error?: string
}

/**
 * Run a PEOPLE or DOMAIN search on treg. The call's cost is split across the
 * leads it returned (rawData.tregCharges.search), so the customer pays only
 * for the leads that are saved.
 */
export async function executeTregPeopleSearch(
  type: "PEOPLE" | "DOMAIN",
  params: Record<string, unknown>,
  limit: number,
  options: { customer?: string | null; idempotencyKey?: string; call?: TregCaller } = {}
): Promise<TregSearchOutcome> {
  const call = options.call ?? callTreg
  const body = buildTregPeopleSearchBody(type, params, limit)
  const result = await call("treg.people.search", body, {
    customer: options.customer,
    feature: type === "DOMAIN" ? "domain-search" : "people-search",
    idempotencyKey: options.idempotencyKey,
  })
  if (!result.ok) {
    return { leads: [], costMicro: result.costMicro, servedBy: result.servedBy, error: result.error }
  }
  const output = tregOutput(result)
  const rows = Array.isArray(output.people) ? (output.people as unknown[]) : []
  const leads = rows
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object" && !Array.isArray(row))
    .map(normalizeTregPerson)
    .filter((lead): lead is LeadRecord => Boolean(lead))
    .slice(0, limit)
  const shares = splitCostMicro(result.costMicro, leads.length)
  const withCost = leads.map((lead, index) => {
    const raw = rawRecord(lead)
    raw.tregServedBy = result.servedBy
    if (type === "DOMAIN") raw.domainSearch = { input: params.companyNameOrWebsite ?? params.domain, via: "treg" }
    addCharge(raw, "search", shares[index] ?? 0)
    return { ...lead, rawData: raw }
  })
  return { leads: withCost, costMicro: result.costMicro, servedBy: result.servedBy }
}

// ---------------------------------------------------------------------------
// Email and phone find
// ---------------------------------------------------------------------------

/** The identity treg needs to find a person's email or phone, or null. */
export function tregIdentity(lead: LeadRecord, includeEmail = false): Record<string, string> | null {
  const identity: Record<string, string> = {}
  const linkedin = asText(lead.linkedinUrl)
  if (isLinkedInProfile(linkedin)) identity.linkedin_url = linkedin
  const fullName = asText(lead.fullName) ||
    [asText(lead.firstName), asText(lead.lastName)].filter(Boolean).join(" ") || undefined
  const domain = tregDomain(lead.companyWebsite)
  if (fullName && domain) {
    identity.full_name = fullName
    identity.domain = domain
  }
  const email = asText(lead.email)
  if (includeEmail && email) identity.email = email
  if (identity.linkedin_url || (identity.full_name && identity.domain) || identity.email) return identity
  return null
}

export type TregFindResult = { value: string | null; costMicro: number; servedBy: string | null }

function isPending(result: TregCallResult): boolean {
  const meta = result.body?._treg
  return result.status === 202 ||
    Boolean(meta && typeof meta === "object" && (meta as { outcome?: unknown }).outcome === "pending")
}

/** One work-email lookup. A miss or failure returns value null. */
export async function findTregEmail(
  lead: LeadRecord,
  options: { customer?: string | null; idempotencyKey?: string; call?: TregCaller } = {}
): Promise<TregFindResult> {
  const identity = tregIdentity(lead)
  if (!identity) return { value: null, costMicro: 0, servedBy: null }
  const call = options.call ?? callTreg
  const result = await call("treg.people.email.find", identity, {
    customer: options.customer,
    feature: "email-find",
    flash: true,
    idempotencyKey: options.idempotencyKey,
  })
  if (!result.ok || result.empty || isPending(result)) {
    return { value: null, costMicro: result.costMicro, servedBy: result.servedBy }
  }
  const output = tregOutput(result)
  const email = asText(output.email) || extractPrimaryEmail(output) || null
  return { value: email && email.includes("@") ? email : null, costMicro: result.costMicro, servedBy: result.servedBy }
}

/** One phone lookup. A miss or failure returns value null. */
export async function findTregPhone(
  lead: LeadRecord,
  options: { customer?: string | null; idempotencyKey?: string; call?: TregCaller } = {}
): Promise<TregFindResult> {
  const identity = tregIdentity(lead, true)
  if (!identity) return { value: null, costMicro: 0, servedBy: null }
  const call = options.call ?? callTreg
  const result = await call("treg.people.phone.find", identity, {
    customer: options.customer,
    feature: "phone-find",
    flash: true,
    idempotencyKey: options.idempotencyKey,
  })
  if (!result.ok || result.empty || isPending(result)) {
    return { value: null, costMicro: result.costMicro, servedBy: result.servedBy }
  }
  const output = tregOutput(result)
  const phone =
    asText(output.phone) ||
    asText(output.phone_number) ||
    asText(output.mobile) ||
    (Array.isArray(output.phones) ? asText(output.phones[0]) : undefined) ||
    null
  return { value: phone, costMicro: result.costMicro, servedBy: result.servedBy }
}

const EMAIL_LOOKUP_CONCURRENCY = 5

/**
 * Fill missing work emails on search results, up to tregMaxEmailLookups().
 * A found email is kept on the lead with its cost on rawData.tregCharges.email.
 */
export async function applyTregEmailFind(
  leads: LeadRecord[],
  options: { customer?: string | null; keyPrefix?: string; call?: TregCaller; max?: number } = {}
): Promise<LeadRecord[]> {
  const max = options.max ?? tregMaxEmailLookups()
  const next = [...leads]
  const targets = leads
    .map((lead, index) => ({ lead, index }))
    .filter(({ lead }) => !asText(lead.email) && tregIdentity(lead))
    .slice(0, max)

  // One lookup can take several seconds, so a few run side by side.
  let cursor = 0
  async function worker() {
    while (cursor < targets.length) {
      const { lead, index } = targets[cursor++]
      const key = options.keyPrefix
        ? `${options.keyPrefix}:email:${asText(lead.linkedinUrl) ?? asText(lead.fullName) ?? index}`
        : undefined
      const found = await findTregEmail(lead, { customer: options.customer, idempotencyKey: key, call: options.call })
      if (!found.value) continue
      const raw = rawRecord(lead)
      raw.workEmailSource = { via: "treg", email: found.value, servedBy: found.servedBy }
      addCharge(raw, "email", found.costMicro)
      next[index] = { ...lead, email: found.value, rawData: raw }
    }
  }
  await Promise.all(Array.from({ length: Math.min(EMAIL_LOOKUP_CONCURRENCY, targets.length) }, worker))
  return next
}
