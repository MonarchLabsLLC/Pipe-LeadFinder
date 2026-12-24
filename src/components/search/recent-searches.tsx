"use client"

import { useFeatureCopy, useFormattingLocale } from "@/lib/localization/account-provider";
import Link from "next/link"
import { formatRelativeTime, summarizeSearch } from "@/lib/search-summary"
import { useRecentSearches, type RecentSearch } from "@/hooks/useSearchAssist"

const SHOWN = 3
const actionClass =
  "inline-flex min-h-11 items-center rounded-md text-primary underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"

/**
 * The last few searches. "Search again" only opens the filled-in form,
 * because running it costs credits. Nothing is drawn until there is
 * something to show.
 */
export function RecentSearches({ onSearchAgain }: { onSearchAgain: (search: RecentSearch) => void }) {
  const regionalText = useFeatureCopy("search");
  const locale = useFormattingLocale()
  const { data } = useRecentSearches()
  if (!data?.searches.length) return null

  return (
    <section aria-labelledby="recent-searches-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="recent-searches-title" className="text-base font-semibold">{regionalText("Your recent searches")}</h2>
        <Link
          href="/lead-search/saved-lists"
          className="inline-flex min-h-11 items-center text-base font-medium text-primary underline-offset-4 hover:underline"
        >{regionalText("See all my lists")}</Link>
      </div>
      <ul className="divide-y border-y">
        {data.searches.slice(0, SHOWN).map((search) => {
          const title = summarizeSearch(search.searchType, search.parameters)
          const status = statusLabel(search, regionalText, locale)
          return (
            <li key={search.id} className="flex flex-col gap-x-4 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">
                  <span className={search.status === "FAILED" ? "font-medium text-foreground" : undefined}>{status}</span>
                  {" · "}
                  <time dateTime={search.createdAt}>{formatRelativeTime(search.createdAt, new Date(), locale)}</time>
                </p>
              </div>
              <div className="flex shrink-0 gap-6 text-base font-medium">
                {search.list && search.resultCount > 0 ? (
                  <Link
                    href={`/lead-search/saved-lists/${search.list.id}`}
                    aria-label={`${regionalText("See leads")}: ${title}`}
                    className={actionClass}
                  >{regionalText("See leads")}</Link>
                ) : null}
                {data.canRerun ? (
                  <button
                    type="button"
                    onClick={() => onSearchAgain(search)}
                    aria-label={`${regionalText("Search again")}: ${title}`}
                    className={actionClass}
                  >{regionalText("Search again")}</button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function statusLabel(search: RecentSearch, t: (text: string) => string, locale: string) {
  if (search.status === "FAILED") return t("This one didn't work")
  if (search.status === "PENDING" || search.status === "RUNNING") return t("Still searching")
  return t(search.resultCount === 1 ? "{count} lead found" : "{count} leads found").replace("{count}", search.resultCount.toLocaleString(locale))
}
