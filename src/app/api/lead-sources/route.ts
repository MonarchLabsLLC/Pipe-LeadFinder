import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { auth } from "@/auth"
import { ensureUser } from "@/lib/ensure-user"
import { LeadSourceError, LEAD_SOURCE_CREDITS, leadSourceLabel, type LeadSourceSettings } from "@/lib/lead-sources"
import { tregDisplayCredits, tregMultiplier } from "@/lib/treg-pricing"
import { isTregConfigured, tregMaxCostUsd } from "@/services/treg-client"
import { denyUnapprovedOwnerUsage, resolveWorkspaceScope } from "@/lib/scale-workspace/guest"
import { getLeadSources, setLeadSources } from "@/services/lead-source-service"

const updateSchema = z.object({
  apify: z.boolean().optional(),
  firecrawl: z.boolean().optional(),
  treg: z.boolean().optional(),
}).refine((value) => value.apify !== undefined || value.firecrawl !== undefined || value.treg !== undefined, {
  message: "Say which source to change",
})

function payload(settings: LeadSourceSettings, canEdit: boolean) {
  // The most one treg call can cost the customer. The markup itself stays internal.
  const tregMaxCredits = Math.ceil(tregDisplayCredits(tregMaxCostUsd() * 1_000_000, tregMultiplier()))
  return {
    ...settings,
    canEdit,
    label: leadSourceLabel(settings),
    tregConfigured: isTregConfigured(),
    recommendation: "Use all three. Apify is best at people, local businesses, and social profiles. Firecrawl is best at company websites, news-style facts, and a work email Apify missed. treg checks many email and phone providers in turn for the contacts that are still missing. Matches are merged into one lead. You pay for each source that adds something new, not a second copy of the same email.",
    apifyNeeds: "Local, company, and influencer search use Apify. With Apify off, people and domain search run on treg.",
    tregNote: `treg uses our key. It searches people from a plain description, then looks up missing work emails and phones across many data providers. The price depends on the provider, up to ${tregMaxCredits} credits per find, and you pay only for leads, emails, and phones it finds. Emails from treg show as Possible email until you verify them.`,
    firecrawlNote: "Firecrawl uses our key. You do not add a Firecrawl key or an Apollo key. A missing work email can be looked up through Firecrawl's data providers, and Apollo is one of those providers. If that provider is not enabled on our Firecrawl team, the lookup is skipped and you are not charged.",
    prices: {
      apify: [
        { label: "Person", credits: LEAD_SOURCE_CREDITS.apifyPeople },
        { label: "Business, company, domain, or influencer", credits: LEAD_SOURCE_CREDITS.apifyOther },
        { label: "Email or phone, only when found", credits: LEAD_SOURCE_CREDITS.apifyEmail },
      ],
      firecrawl: [
        { label: "Website email, only when found", credits: LEAD_SOURCE_CREDITS.firecrawlWebsiteEmail },
        { label: "Company findings", credits: LEAD_SOURCE_CREDITS.firecrawlFindings },
        { label: "Work email, only when found", credits: LEAD_SOURCE_CREDITS.firecrawlWorkEmail },
      ],
      treg: [
        { label: "Person, email, or phone found", credits: null, note: `up to ${tregMaxCredits} credits` },
      ],
    },
  }
}

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const scope = await resolveWorkspaceScope(session, { method: "GET", path: "/api/lead-sources" })
  if (!scope.ok) return scope.response
  await ensureUser(session)
  const settings = await getLeadSources(scope.tenantUserId)
  return NextResponse.json(payload(settings, !scope.isGuest))
}

export async function PUT(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const scope = await resolveWorkspaceScope(session, { method: "PUT", path: "/api/lead-sources" })
  if (!scope.ok) return scope.response
  const ownerUsageDenied = denyUnapprovedOwnerUsage(scope)
  if (ownerUsageDenied) return ownerUsageDenied
  if (scope.isGuest) {
    return NextResponse.json({ error: "Only the workspace owner can change lead sources." }, { status: 403 })
  }
  await ensureUser(session)
  const body = await req.json().catch(() => null)
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid lead sources" }, { status: 400 })
  }
  try {
    const settings = await setLeadSources(scope.tenantUserId, parsed.data)
    return NextResponse.json(payload(settings, true))
  } catch (error) {
    if (error instanceof LeadSourceError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    throw error
  }
}
