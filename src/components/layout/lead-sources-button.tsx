"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import * as React from "react"
import { Database } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { LEAD_SOURCE_CREDITS, leadSourceLabel, type LeadSourceSettings } from "@/lib/lead-sources"

type LeadSourceResponse = LeadSourceSettings & {
  canEdit: boolean
  label: string
  recommendation: string
  apifyNeeds: string
  firecrawlNote: string
  prices: {
    apify: Array<{ label: string; credits: number }>
    firecrawl: Array<{ label: string; credits: number }>
  }
}

const fallback: LeadSourceResponse = {
  apify: true,
  firecrawl: true,
  canEdit: true,
  label: leadSourceLabel({ apify: true, firecrawl: true }),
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
  },
}

function PriceList({ rows }: { rows: Array<{ label: string; credits: number }> }) {
  const regionalText = useFeatureCopy("layout");
  return (
    <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
      {rows.map((row) => (
        <li key={row.label} className="flex justify-between gap-3">
          <span>{row.label}</span>
          <span className="shrink-0 tabular-nums">{row.credits}{" "}{regionalText("credits")}</span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Always-available lead source control. Both engines default on. The same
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
          className="h-8 gap-1.5 px-2.5 text-xs font-medium"
          aria-label={`Lead sources: ${data.label}`}
        >
          <Database aria-hidden className="size-3.5" />
          <span className="hidden md:inline">{regionalText("Lead sources")}</span>
          <span className="text-muted-foreground">{data.label}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96">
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
        </div>
      </PopoverContent>
    </Popover>
  )
}
