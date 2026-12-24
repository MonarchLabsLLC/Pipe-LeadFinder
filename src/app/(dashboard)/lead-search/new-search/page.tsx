"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { SearchType } from "@/generated/prisma/enums"
import { SearchTypeChoice } from "@/components/search/search-type-choice"
import { PeopleSearchForm } from "@/components/search/people-search-form"
import { LocalSearchForm } from "@/components/search/local-search-form"
import { CompanySearchForm } from "@/components/search/company-search-form"
import { DomainSearchForm } from "@/components/search/domain-search-form"
import { InfluencerSearchForm } from "@/components/search/influencer-search-form"
import { AgentFrontDoor } from "@/components/agent/agent-front-door"
import { RecentSearches } from "@/components/search/recent-searches"
import { SEARCH_GUIDE_BY_TYPE } from "@/components/search/search-guide"
import { useSearchMutation } from "@/hooks/useSearch"
import type { RecentSearch } from "@/hooks/useSearchAssist"
import { useCreateList, useDeleteList } from "@/hooks/useLists"
import { appToast } from "@/lib/app-toast"
import { AUTO_LIST_ID, buildAutoListName } from "@/lib/search-summary"

// Each form narrows this to its own input type.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FormValues = Record<string, any>

const FORMS = {
  PEOPLE: PeopleSearchForm,
  LOCAL: LocalSearchForm,
  COMPANY: CompanySearchForm,
  DOMAIN: DomainSearchForm,
  INFLUENCER: InfluencerSearchForm,
} as Record<
  SearchType,
  React.ComponentType<{
    onSubmit: (data: FormValues) => void
    isLoading?: boolean
    initialValues?: FormValues
  }>
>

/** What the page shows: the chat, the "what are you looking for" choice, or one form. */
type View = "chat" | "choose" | SearchType

/** The view lives in the address, so the browser's Back button works. */
function viewFromParam(param: string | null): View {
  if (!param) return "chat"
  const type = param.toUpperCase()
  return type in FORMS ? (type as SearchType) : "choose"
}

/**
 * New search shows one thing at a time: the chat, or a short form in its
 * place. The chat stays mounted behind the form so an open conversation is
 * still there on the way back.
 */
export default function NewSearchPage() {
  const regionalText = useFeatureCopy("search");
  const view = viewFromParam(useSearchParams().get("form"))
  const [prefill, setPrefill] = useState<{ type: SearchType; values: FormValues } | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const router = useRouter()
  const searchMutation = useSearchMutation()
  const createList = useCreateList()
  const deleteList = useDeleteList()

  // A new view starts at its heading, for the eye and for screen readers.
  useEffect(() => {
    if (view === "chat") return
    document.getElementById("main-content")?.scrollTo({ top: 0 })
    headingRef.current?.focus({ preventScroll: true })
  }, [view])

  function show(next: View) {
    const query = next === "chat" ? "" : `?form=${next.toLowerCase()}`
    window.history.pushState(null, "", `${window.location.pathname}${query}`)
  }

  function openForm(type: SearchType, values?: FormValues) {
    setPrefill(values ? { type, values: { ...values } } : null)
    show(type)
  }

  function searchAgain(search: RecentSearch) {
    const { duplicatePolicy: _policy, ...values } = search.parameters ?? {}
    void _policy
    openForm(search.searchType, search.list ? { ...values, listId: search.list.id } : values)
  }

  async function handleSubmit(type: SearchType, data: FormValues) {
    const { listId: chosenListId, ...params } = data
    let listId = chosenListId as string
    let createdListId: string | null = null
    try {
      if (listId === AUTO_LIST_ID) {
        const created = await createList.mutateAsync({
          name: buildAutoListName(type, params),
          type,
        })
        listId = created.id
        createdListId = created.id
      }
      const result = await searchMutation.mutateAsync({
        type,
        params: { ...params, listId },
      })
      appToast.success(
        "Search queued",
        "You can leave this page while PipeLeads finds and saves your results."
      )
      if (result.listId) {
        router.push(`/lead-search/saved-lists/${result.listId}?jobId=${result.jobId}`)
      } else {
        router.push("/lead-search/saved-lists")
      }
    } catch (err) {
      // Don't leave behind an empty list we made for a search that never ran.
      if (createdListId) deleteList.mutate(createdListId)
      appToast.error("search", err)
    }
  }

  const Form = view === "chat" || view === "choose" ? null : FORMS[view]
  const filledIn = prefill !== null && prefill.type === view

  return (
    <>
      <div hidden={view !== "chat"}>
        <AgentFrontDoor
          onSuggested={(suggestion) => openForm(suggestion.searchType, suggestion.fields)}
          onEditSearch={openForm}
        >
          <p className="text-center text-base text-muted-foreground">
            {regionalText("Don't feel like typing?")}{" "}
            <button
              type="button"
              onClick={() => show("choose")}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md font-medium text-primary underline underline-offset-4 hover:no-underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {regionalText("Fill in a short form instead")}
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </p>
          <RecentSearches onSearchAgain={searchAgain} />
        </AgentFrontDoor>
      </div>

      {view !== "chat" ? (
        <div className="mx-auto w-full max-w-xl pb-10">
          <button
            type="button"
            onClick={() => show(Form && !filledIn ? "choose" : "chat")}
            className="-mx-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-base font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ArrowLeft className="size-5" aria-hidden />
            {regionalText("Back")}
          </button>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mt-3 text-3xl font-semibold tracking-tight text-balance outline-none"
          >
            {regionalText(Form ? SEARCH_GUIDE_BY_TYPE[view as SearchType].headline : "What are you looking for?")}
          </h1>
          {filledIn ? (
            <p className="mt-2 text-base text-muted-foreground">
              {regionalText("We filled this in for you. Check it, then press the button at the bottom.")}{" "}
              <button
                type="button"
                onClick={() => show("choose")}
                className="font-medium text-primary underline underline-offset-4 hover:no-underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {regionalText("Look for something else")}
              </button>
            </p>
          ) : null}
          <div className="mt-8">
            {Form ? (
              <Form
                key={view}
                onSubmit={(data) => handleSubmit(view as SearchType, data)}
                isLoading={searchMutation.isPending || createList.isPending}
                initialValues={filledIn ? prefill.values : undefined}
              />
            ) : (
              <SearchTypeChoice onChoose={(type) => openForm(type)} />
            )}
          </div>
        </div>
      ) : null}
    </>
  )
}
