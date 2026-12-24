import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { DEFAULT_LEAD_SOURCES, LEAD_SOURCE_CREDITS, LeadSourceError, leadSourceLabel } from "@/lib/lead-sources"
import { tregMultiplier } from "@/lib/treg-pricing"
import { isTregConfigured } from "@/services/treg-client"
import { verifySignedRequest } from "@/lib/suite-link/signing"
import {
  getLeadSourcesBySubject,
  setLeadSourcesBySubject,
} from "@/services/lead-source-service"

const OUTREACH_APP_ID = "pipeleadsoutreach"

const bodySchema = z.object({
  requestId: z.string().uuid(),
  subject: z.string().min(1).max(200),
  email: z.string().email(),
  action: z.enum(["get", "set"]),
  apify: z.boolean().optional(),
  firecrawl: z.boolean().optional(),
  treg: z.boolean().optional(),
})

/**
 * Outreach Agent reads and writes the same lead-source preference Lead Finder
 * enforces. Signed the same way as the other service calls, with the caller
 * app id pipeleadsoutreach. Disabled until the shared secret is at least 32
 * characters.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.LEADFINDER_OUTREACH_SERVICE_SECRET ?? ""
  if (secret.length < 32) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const rawBody = await req.text()
  const headers = Object.fromEntries(req.headers.entries())
  if (headers["x-scaleplus-app"] !== OUTREACH_APP_ID) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const signed = verifySignedRequest(
    secret,
    { ...headers, "x-scaleplus-app": "pipeleadsfinder" },
    rawBody
  )
  if (!signed) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
  const parsed = bodySchema.safeParse(parsedJson)
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  if (parsed.data.requestId !== headers["x-scaleplus-request-id"]) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const settings = parsed.data.action === "set"
      ? await setLeadSourcesBySubject(parsed.data.subject, parsed.data.email, parsed.data)
      : (await getLeadSourcesBySubject(parsed.data.subject)) ?? DEFAULT_LEAD_SOURCES
    return NextResponse.json({
      ...settings,
      label: leadSourceLabel(settings),
      prices: LEAD_SOURCE_CREDITS,
      tregConfigured: isTregConfigured(),
      tregPriceMultiplier: tregMultiplier(),
    })
  } catch (error) {
    if (error instanceof LeadSourceError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 })
    }
    throw error
  }
}
