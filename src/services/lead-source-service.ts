import { prisma } from "@/lib/prisma"
import {
  DEFAULT_LEAD_SOURCES,
  normalizeLeadSources,
  type LeadSourceSettings,
} from "@/lib/lead-sources"

export async function getLeadSources(userId: string): Promise<LeadSourceSettings> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { apifyLeadSource: true, firecrawlLeadSource: true, tregLeadSource: true },
    })
    if (!user) return DEFAULT_LEAD_SOURCES
    return {
      apify: user.apifyLeadSource !== false,
      firecrawl: user.firecrawlLeadSource !== false,
      treg: user.tregLeadSource !== false,
    }
  } catch (error) {
    // The columns are added by prisma/migrations/add-lead-sources.sql. Until
    // that runs, keep today's behavior: every source on.
    console.error("[LeadSources] Using the default sources:", (error as Error).message)
    return DEFAULT_LEAD_SOURCES
  }
}

export async function setLeadSources(
  userId: string,
  input: { apify?: boolean; firecrawl?: boolean; treg?: boolean }
): Promise<LeadSourceSettings> {
  const current = await getLeadSources(userId)
  const next = normalizeLeadSources({ ...current, ...input })
  await prisma.user.update({
    where: { id: userId },
    data: { apifyLeadSource: next.apify, firecrawlLeadSource: next.firecrawl, tregLeadSource: next.treg },
  })
  return next
}

export async function getLeadSourcesBySubject(subject: string): Promise<LeadSourceSettings | null> {
  const user = await prisma.user.findFirst({
    where: { OR: [{ id: subject }, { keycloakSubId: subject }] },
    select: { apifyLeadSource: true, firecrawlLeadSource: true, tregLeadSource: true },
  })
  if (!user) return null
  return {
    apify: user.apifyLeadSource !== false,
    firecrawl: user.firecrawlLeadSource !== false,
    treg: user.tregLeadSource !== false,
  }
}

export async function setLeadSourcesBySubject(
  subject: string,
  email: string,
  input: { apify?: boolean; firecrawl?: boolean; treg?: boolean }
): Promise<LeadSourceSettings> {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ id: subject }, { keycloakSubId: subject }, { email }] },
    select: { id: true, apifyLeadSource: true, firecrawlLeadSource: true, tregLeadSource: true },
  })
  const next = normalizeLeadSources({
    apify: input.apify ?? existing?.apifyLeadSource ?? true,
    firecrawl: input.firecrawl ?? existing?.firecrawlLeadSource ?? true,
    treg: input.treg ?? existing?.tregLeadSource ?? true,
  })
  if (!existing) {
    await prisma.user.create({
      data: {
        id: subject,
        email,
        keycloakSubId: subject,
        apifyLeadSource: next.apify,
        firecrawlLeadSource: next.firecrawl,
        tregLeadSource: next.treg,
      },
    })
    return next
  }
  await prisma.user.update({
    where: { id: existing.id },
    data: { apifyLeadSource: next.apify, firecrawlLeadSource: next.firecrawl, tregLeadSource: next.treg },
  })
  return next
}
