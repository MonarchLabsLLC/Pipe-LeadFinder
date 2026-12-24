"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useId, useState, type FormEventHandler, type ReactNode } from "react"
import { ChevronDown, CircleAlert, Loader2 } from "lucide-react"
import type { SearchType } from "@/generated/prisma/enums"
import { AUTO_LIST_ID, SEARCH_RESULT_LIMITS } from "@/lib/search-summary"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ListSelector } from "@/components/search/list-selector"
import { SearchCostEstimate } from "@/components/search/search-cost-estimate"

/**
 * The shared pieces of the five search forms. Every form is one column: one
 * or two questions, how many, then the cost and one button. Everything else
 * waits under "More options".
 */

/** Big enough to read and tap comfortably (48px, 16px text). */
export const controlClass = "h-12 bg-card px-4 text-base md:text-base"

export interface FieldControlProps {
  id: string
  "aria-invalid"?: true
  "aria-describedby"?: string
}

/** A question, its control, a hint and an error, wired together for screen readers. */
export function SearchField({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string | false
  children: (control: FieldControlProps) => ReactNode
}) {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ")
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-base font-semibold text-foreground">{label}</label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy || undefined,
      })}
      {hint ? <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm font-medium text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}
    </div>
  )
}

const ANY = "__any__"

/** An optional choice that can always be set back to "Any". */
export function OptionalSelect({
  options,
  value,
  onChange,
  control,
}: {
  options: readonly { value: string; label: string }[]
  value: string | undefined
  onChange: (value: string | undefined) => void
  control: FieldControlProps
}) {
  const regionalText = useFeatureCopy("search");
  return (
    <Select value={value || ANY} onValueChange={(next) => onChange(next === ANY ? undefined : next)}>
      <SelectTrigger {...control} className="w-full bg-card px-4 text-base data-[size=default]:h-12">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY} className="py-2.5 text-base">{regionalText("Any")}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="py-2.5 text-base">
            {regionalText(option.label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** One choice out of a few, all visible: native radios drawn as a row of buttons. */
export function ChoiceRow({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string
  options: readonly { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-2 text-base font-semibold text-foreground">{legend}</legend>
      <div className="flex gap-1 rounded-lg border bg-muted/50 p-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-md px-2 text-base font-medium text-muted-foreground transition-colors hover:text-foreground has-checked:bg-primary has-checked:text-primary-foreground has-checked:shadow-sm has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function SearchFormShell({
  searchType,
  onSubmit,
  isLoading,
  children,
  resultsLimit,
  onResultsLimitChange,
  more,
  moreOpenByDefault = false,
  listId,
  onListChange,
  autoName,
  hasErrors,
}: {
  searchType: SearchType
  onSubmit: FormEventHandler<HTMLFormElement>
  isLoading?: boolean
  /** The one or two questions this search really needs. */
  children: ReactNode
  resultsLimit: number | undefined
  onResultsLimitChange: (limit: number) => void
  /** Optional filters, folded away until asked for. */
  more?: ReactNode
  moreOpenByDefault?: boolean
  listId: string | undefined
  onListChange: (listId: string) => void
  autoName: string
  hasErrors: boolean
}) {
  const regionalText = useFeatureCopy("search");
  const [moreOpen, setMoreOpen] = useState(moreOpenByDefault)
  const [pickingList, setPickingList] = useState(false)
  const limits = [...SEARCH_RESULT_LIMITS[searchType]]
  // A search prepared in the chat may ask for a number the row doesn't offer.
  if (resultsLimit && !limits.includes(resultsLimit)) limits.push(resultsLimit)
  limits.sort((a, b) => a - b)

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-7">
      {children}

      <ChoiceRow
        legend={regionalText("How many would you like?")}
        options={limits.map((limit) => ({ value: String(limit), label: String(limit) }))}
        value={String(resultsLimit ?? limits[0])}
        onChange={(value) => onResultsLimitChange(Number(value))}
      />

      {more ? (
        <Collapsible open={moreOpen} onOpenChange={setMoreOpen}>
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="-mx-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-base font-medium text-primary transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <ChevronDown
                className={cn("size-5 transition-transform duration-200", moreOpen && "rotate-180")}
                aria-hidden
              />
              {regionalText(moreOpen ? "Hide extra options" : "More options (you can skip these)")}
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="mt-4 space-y-6 border-l-2 pl-4 sm:pl-6">{more}</div>
          </CollapsibleContent>
        </Collapsible>
      ) : null}

      <div className="space-y-5 border-t pt-6">
        {listId === AUTO_LIST_ID && !pickingList ? (
          <p className="text-base text-foreground">
            {regionalText("We'll save them in a new list called")}{" "}
            <span className="font-semibold break-words">{autoName}</span>.{" "}
            <button
              type="button"
              onClick={() => setPickingList(true)}
              className="inline-flex min-h-6 items-center font-medium text-primary underline underline-offset-4 hover:no-underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {regionalText("Use a different list")}
            </button>
          </p>
        ) : (
          <ListSelector value={listId} onChange={onListChange} searchType={searchType} autoName={autoName} />
        )}

        <SearchCostEstimate searchType={searchType} resultsLimit={resultsLimit} />

        <div aria-live="polite">
          {hasErrors ? (
            <p className="mb-3 text-base font-medium text-destructive">
              {regionalText("Something above needs an answer before we can search.")}
            </p>
          ) : null}
        </div>
        <Button type="submit" disabled={isLoading} className="h-14 w-full text-lg font-semibold">
          {isLoading ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden />
              {regionalText("Starting your search…")}
            </>
          ) : (
            regionalText("Find my leads")
          )}
        </Button>
      </div>
    </form>
  )
}
