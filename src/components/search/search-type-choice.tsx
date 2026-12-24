"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { ChevronRight } from "lucide-react"
import type { SearchType } from "@/generated/prisma/enums"
import { SEARCH_GUIDE } from "@/components/search/search-guide"

/** First question of the form: five plain choices, each opens its own short form. */
export function SearchTypeChoice({ onChoose }: { onChoose: (type: SearchType) => void }) {
  const regionalText = useFeatureCopy("search");
  return (
    <ul className="space-y-3">
      {SEARCH_GUIDE.map((entry) => (
        <li key={entry.type}>
          <button
            type="button"
            onClick={() => onChoose(entry.type)}
            className="group flex min-h-20 w-full items-center gap-4 rounded-xl border bg-card p-4 text-left shadow-xs transition-colors hover:border-primary/50 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none sm:px-5"
          >
            <entry.icon className="size-6 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-semibold">{regionalText(entry.headline)}</span>
              <span className="block text-base text-muted-foreground">{regionalText(entry.hint)}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  )
}
