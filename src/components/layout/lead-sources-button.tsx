"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import * as React from "react"
import { Database } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { LEAD_SOURCE_CREDITS, leadSourceLabel, type LeadSourceSettings } from "@/lib/lead-sources"

type PriceRow = { label: string; credits: number | null; note?: string }

type LeadSourceResponse = LeadSourceSettings & {
  canEdit: boolean
  label: string
  recommendation: string
  apifyNeeds: string
  firecrawlNote: string
  tregNote: string
  tregConfigured: boolean
  prices: {
    apify: PriceRow[]
    firecrawl: PriceRow[]
    treg: PriceRow[]
  }
}

const fallback: LeadSourceResponse = {
  apify: true,
  firecrawl: true,
  treg: true,
  canEdit: true,
  label: leadSourceLabel({ apify: true, firecrawl: true, treg: true }),
  tregConfigured: false,
  tregNote:
    "treg uses our key. It searches people from a plain description, then looks up missing work emails and phones across many data providers. The price depends on the provider, and you pay only for what it finds.",
  recommendation:
    "Use both. Apify is best at people, local businesses, and social profiles. Firecrawl is best at company websites and a work email Apify missed. Matches are merged into one lead. You pay for each source that adds something new, not a second copy of the same email.",
  apifyNeeds: "People, local, company, domain, and influencer search use Apify.",
  firecrawlNote:
    "Firecrawl uses our key. There is no Firecrawl key and no Apollo key to add. A missing work email is looked up through Firecrawl's data providers. Apollo is one of those providers, not a separate account.",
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
    treg: [{ label: "Person, email, or phone found", credits: null, note: "Varies, only when found" }],
  },
}

function PriceList({ rows }: { rows: PriceRow[] }) {
  const regionalText = useFeatureCopy("layout");
  return (
    <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
      {rows.map((row) => (
        <li key={row.label} className="flex justify-between gap-3">
          <span>{row.label}</span>
          <span className="shrink-0 tabular-nums">
            {row.credits === null ? row.note : <>{row.credits}{" "}{regionalText("credits")}</>}
          </span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Always-available lead source control. Every engine defaults on. The same
 * preference is what a search charges against.
 */
export function LeadSourcesButton() {
  const regionalText = useFeatureCopy("layout");
  const [open, setOpen] = React.useState(false)
  const [data, setData] = React.useState<LeadSourceResponse>(fallback)
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    void fetch("/api/lead-sources", { credentials: "same-origin" })
      .then(async (response) => (response.ok ? response.json() : null))
      .then((body: LeadSourceResponse | null) => {
        if (!cancelled && body?.label) setData(body)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  async function update(next: Partial<LeadSourceSettings>) {
    setSaving(true)
    try {
      const response = await fetch("/api/lead-sources", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      })
      const body = (await response.json().catch(() => null)) as LeadSourceResponse & { error?: string } | null
      if (!response.ok || !body?.label) {
        toast.error(body?.error || "Could not update lead sources")
        return
      }
      setData(body)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs font-medium max-[374px]:hidden"
          aria-label={`Lead sources: ${data.label}`}
        >
          <Database aria-hidden className="size-3.5" />
          <span className="hidden lg:inline">{regionalText("Lead sources")}</span>
          <span className="hidden text-muted-foreground 2xl:inline">{data.label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-(--radix-popover-content-available-height) w-96 max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain"
      >
        <div className="space-y-3">
          <div>
            <h2 className="text-sm font-medium">{regionalText("Lead sources")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{data.recommendation}</p>
          </div>
          <div className="space-y-3 rounded-md border p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{regionalText("Apify")}</p>
                <p className="text-xs text-muted-foreground">{regionalText("Recommended. People, maps, and social profiles.")}</p>
              </div>
              <Switch
                checked={data.apify}
                disabled={saving || !data.canEdit}
                aria-label={regionalText("Use Apify")}
                onCheckedChange={(checked) => void update({ apify: checked })}
              />
            </div>
            <PriceList rows={data.prices.apify} />
            <p className="text-xs text-muted-foreground">{data.apifyNeeds}</p>
          </div>
          <div className="space-y-3 rounded-md border p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{regionalText("Firecrawl")}</p>
                <p className="text-xs text-muted-foreground">{regionalText("Recommended with Apify. Websites and missing work emails.")}</p>
              </div>
              <Switch
                checked={data.firecrawl}
                disabled={saving || !data.canEdit}
                aria-label={regionalText("Use Firecrawl")}
                onCheckedChange={(checked) => void update({ firecrawl: checked })}
              />
            </div>
            <PriceList rows={data.prices.firecrawl} />
            <p className="text-xs text-muted-foreground">{data.firecrawlNote}</p>
          </div>
          <div className="space-y-3 rounded-md border p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">treg</p>
                <p className="text-xs text-muted-foreground">{regionalText("People from a plain description, plus missing emails and phones.")}</p>
              </div>
              <Switch
                checked={data.treg}
                disabled={saving || !data.canEdit}
                aria-label={regionalText("Use treg")}
                onCheckedChange={(checked) => void update({ treg: checked })}
              />
            </div>
            <PriceList rows={data.prices.treg ?? fallback.prices.treg} />
            <p className="text-xs text-muted-foreground">{data.tregNote}</p>
            {!data.tregConfigured ? (
              <p className="text-xs text-muted-foreground">{regionalText("Not connected yet. treg is skipped until the server has a treg key.")}</p>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
