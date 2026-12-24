"use client"

import { useFeatureCopy, useFormattingLocale } from "@/lib/localization/account-provider";
import { TriangleAlert } from "lucide-react"
import type { SearchType } from "@/generated/prisma/enums"
import { useCredits } from "@/contexts/credits-context"
import { usePipeLeadsPricing } from "@/hooks/usePipeLeadsPricing"
import {
  formatDisplayCredits,
  getPipeLeadsCreditCost,
  getScaledDisplayCredits,
} from "@/lib/pipeleads-credit-pricing"
import { estimateSearchCost } from "@/lib/search-summary"
import { SEARCH_GUIDE_BY_TYPE } from "@/components/search/search-guide"

/**
 * The most a search can cost, said plainly above the search button. It
 * follows the number picked, and warns (without blocking: the server guard
 * does that) when the worst case is more than the balance.
 */
export function SearchCostEstimate({
  searchType,
  resultsLimit,
}: {
  searchType: SearchType
  resultsLimit: unknown
}) {
  const locale = useFormattingLocale()
  const regionalText = useFeatureCopy("search");
  const guide = SEARCH_GUIDE_BY_TYPE[searchType]
  const { pricingMap } = usePipeLeadsPricing()
  const { balance, purchaseUrl } = useCredits()
  const perResult = getScaledDisplayCredits(getPipeLeadsCreditCost(guide.creditAction, pricingMap))
  const estimate = estimateSearchCost(perResult, resultsLimit, balance?.availableCredits)

  return (
    <div className="space-y-3 text-base" aria-live="polite">
      <p>
        <span className="font-semibold tabular-nums">
          {regionalText("This will cost {credits} credits at most.").replace("{credits}", () => formatDisplayCredits(estimate.maxCredits, locale))}
        </span>{" "}
        <span className="text-muted-foreground">
          {regionalText("You only pay for the leads we find.")}
          {guide.costNote ? " " + regionalText(guide.costNote) : null}
        </span>
      </p>
      {estimate.exceedsBalance && balance ? (
        <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-foreground">
          <TriangleAlert className="mt-1 size-4 shrink-0 text-warning" aria-hidden />
          <p>
            {regionalText("You have {credits} credits, so this could cost more than you have.").replace("{credits}", () => formatDisplayCredits(balance.availableCredits, locale))}{" "}
            <a
              href={purchaseUrl}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-primary underline underline-offset-4 hover:no-underline"
            >{regionalText("Add credits")}</a>
          </p>
        </div>
      ) : null}
    </div>
  )
}
