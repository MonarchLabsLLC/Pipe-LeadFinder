import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { denyUnapprovedOwnerUsage, resolveWorkspaceScope } from "@/lib/scale-workspace/guest"
import { prisma } from "@/lib/prisma"
import { enrichPhoneWithSource } from "@/services/enrich-service"
import { chargeEnrichment } from "@/services/enrichment-billing"
import { guardCredits } from "@/lib/credit-guard"
import { publicLead } from "@/lib/public-lead"

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const scope = await resolveWorkspaceScope(session, {
    method: "POST",
    path: "/api/enrich/phone",
  })
  if (!scope.ok) {
    return scope.response
  }
  const ownerUsageDenied = denyUnapprovedOwnerUsage(scope)
  if (ownerUsageDenied) return ownerUsageDenied

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  const { leadId } = body as { leadId?: string }

  if (!leadId || typeof leadId !== "string") {
    return NextResponse.json(
      { error: "leadId is required" },
      { status: 400 }
    )
  }

  // Verify the lead is reachable through one of the current user's lists.
  const lead = await prisma.lead.findFirst({
    where: {
      id: leadId,
      listEntries: { some: { list: { userId: scope.tenantUserId } } },
    },
  })
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 })
  }
  if (lead.phone && lead.phoneStatus === "FOUND") {
    return NextResponse.json(publicLead(lead))
  }

  const blocked = await guardCredits(scope.tenantUserId, scope.tenantEmail)
  if (blocked) return blocked

  try {
    const outcome = await enrichPhoneWithSource(leadId)
    const updated = outcome.lead

    // Charge when this lookup produced a phone the lead did not already have
    // (a stale number without FOUND status counts as missing). treg finds are
    // billed at treg's cost x TREG_PRICE_MULTIPLIER.
    if (updated.phone && updated.phoneStatus === "FOUND") {
      await chargeEnrichment(
        scope.tenantUserId,
        "phone",
        outcome,
        { leadId },
        scope.tenantEmail
      )
    }

    return NextResponse.json(publicLead(updated))
  } catch (error) {
    console.error("Phone enrichment failed:", error)
    return NextResponse.json(
      { error: "Phone enrichment failed" },
      { status: 500 }
    )
  }
}
