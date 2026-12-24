"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Loader2, TriangleAlert } from "lucide-react"
import type { SearchType } from "@/generated/prisma/enums"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SearchAssistError, useInterpretSearch } from "@/hooks/useSearchAssist"
import { DESCRIBE_EXAMPLES } from "@/components/search/search-guide"

const ROTATE_MS = 3_500

export interface SearchSuggestion {
  searchType: SearchType
  fields: Record<string, unknown>
  explanation: string
}

/**
 * "Describe who you want": one sentence in, the matching search pre-filled
 * out. It never runs a search — the user reviews the form first.
 */
export function DescribeSearch({ onSuggested }: { onSuggested: (suggestion: SearchSuggestion) => void }) {
  const regionalText = useFeatureCopy("search");
  const [text, setText] = useState("")
  const [focused, setFocused] = useState(false)
  const [exampleIndex, setExampleIndex] = useState(0)
  const [notice, setNotice] = useState<{ message: string; purchaseUrl?: string } | null>(null)
  const interpret = useInterpretSearch()
  const inputRef = useRef<HTMLInputElement>(null)

  // The box is server-rendered, so it can take keystrokes before React
  // hydrates it. It is uncontrolled (no value prop) so hydration leaves those
  // characters in place; here we adopt whatever was typed so far.
  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    if (input.value) setText(input.value)
    if (document.activeElement === input) setFocused(true)
  }, [])

  useEffect(() => {
    if (focused || text) return
    const id = window.setInterval(
      () => setExampleIndex((i) => (i + 1) % DESCRIBE_EXAMPLES.length),
      ROTATE_MS
    )
    return () => window.clearInterval(id)
  }, [focused, text])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const value = text.trim()
    if (value.length < 3 || interpret.isPending) return
    setNotice(null)
    try {
      const result = await interpret.mutateAsync(value)
      if (!result.ok) {
        setNotice({ message: result.message })
        return
      }
      onSuggested(result)
    } catch (error) {
      setNotice(
        error instanceof SearchAssistError
          ? { message: error.message, purchaseUrl: error.purchaseUrl }
          : { message: "The search assistant is unavailable right now. You can fill in the form instead." }
      )
    }
  }

  const placeholder = regionalText("Try “{example}”").replace("{example}", () => regionalText(DESCRIBE_EXAMPLES[exampleIndex]))

  return (
    <section aria-labelledby="describe-search-title" className="pt-8 sm:pt-14">
      <h1
        id="describe-search-title"
        className="text-center text-3xl font-semibold tracking-tight text-balance sm:text-5xl"
      >{regionalText("Who do you want to find?")}</h1>
      <p className="mx-auto mt-3 max-w-xl text-center text-base text-balance text-muted-foreground">{regionalText("Say it in your own words. We'll fill in the search for you, and you check it before anything runs.")}</p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="describe-search-input" className="sr-only">{regionalText("Describe who you're looking for")}</label>
        <Input
          id="describe-search-input"
          ref={inputRef}
          onChange={(event) => setText(event.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          maxLength={500}
          autoComplete="off"
          disabled={interpret.isPending}
          className="h-14 shrink-0 bg-card px-5 text-lg sm:flex-1 md:text-lg"
        />
        <Button
          type="submit"
          className="h-14 px-8 text-lg font-semibold"
          disabled={interpret.isPending || text.trim().length < 3}
        >
          {interpret.isPending ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden />{regionalText("Reading…")}</>
          ) : (
            regionalText("Next")
          )}
        </Button>
      </form>

      <div aria-live="polite">
        {interpret.isPending ? (
          <p className="mt-3 text-base text-muted-foreground">{regionalText("Matching your description to a search…")}</p>
        ) : notice ? (
          <p className="mt-3 flex items-start gap-2 text-base text-foreground">
            <TriangleAlert className="mt-1 size-4 shrink-0 text-warning" aria-hidden />
            <span>
              {regionalText(notice.message)}
              {notice.purchaseUrl ? (
                <>
                  {" "}
                  <a
                    href={notice.purchaseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary underline-offset-2 hover:underline"
                  >{regionalText("Open Credit Wallet")}</a>
                </>
              ) : null}
            </span>
          </p>
        ) : null}
      </div>
    </section>
  )
}
