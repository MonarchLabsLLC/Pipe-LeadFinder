/**
 * @vitest-environment happy-dom
 *
 * Searches cost credits. "Search again" must only open the filled-in form,
 * and a form with nothing to search for must say so instead of doing nothing.
 */
import { act, type ReactNode } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

const search = {
  id: "s1",
  searchType: "LOCAL",
  parameters: { businessType: "dentist", location: "Tampa, FL", resultsLimit: 25 },
  resultCount: 23,
  status: "COMPLETED",
  createdAt: new Date().toISOString(),
  list: { id: "l1", name: "Dentist" },
}
const api = vi.hoisted(() => ({ canRerun: true }))

vi.mock("@/lib/localization/account-provider", () => ({
  useFeatureCopy: () => (text: string) => text,
  useFormattingLocale: () => "en",
}))
vi.mock("@/hooks/useSearchAssist", () => ({
  useRecentSearches: () => ({ data: { searches: [search], canRerun: api.canRerun } }),
}))
vi.mock("@/components/search/search-cost-estimate", () => ({ SearchCostEstimate: () => null }))
vi.mock("@/components/search/list-selector", () => ({ ListSelector: () => null }))

import { CompanySearchForm } from "@/components/search/company-search-form"
import { LocalSearchForm } from "@/components/search/local-search-form"
import { RecentSearches } from "@/components/search/recent-searches"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let root: Root
const render = (node: ReactNode) => act(() => root.render(node))
const button = (text: string) => [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === text)
const submit = () => act(async () => {
  host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
  await new Promise((resolve) => setTimeout(resolve, 20))
})

beforeEach(() => {
  api.canRerun = true
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
})

it("hands a past search to the form without calling the server", () => {
  const fetchSpy = vi.fn()
  vi.stubGlobal("fetch", fetchSpy)
  const onSearchAgain = vi.fn()
  render(<RecentSearches onSearchAgain={onSearchAgain} />)
  act(() => button("Search again")!.click())
  expect(onSearchAgain).toHaveBeenCalledWith(search)
  expect(fetchSpy).not.toHaveBeenCalled()
})

it("hides Search again from guests, who cannot run searches", () => {
  api.canRerun = false
  render(<RecentSearches onSearchAgain={vi.fn()} />)
  expect(button("Search again")).toBeUndefined()
})

it("says what is missing when a company search is empty", async () => {
  const onSubmit = vi.fn()
  render(<CompanySearchForm onSubmit={onSubmit} />)
  await submit()
  expect(onSubmit).not.toHaveBeenCalled()
  expect(host.textContent).toContain("Type a kind of company, like marketing agency.")
})

it("submits a prefilled search with its own list and number", async () => {
  const onSubmit = vi.fn()
  render(<LocalSearchForm onSubmit={onSubmit} initialValues={{ ...search.parameters, listId: "l1" }} />)
  await submit()
  expect(onSubmit.mock.calls[0][0]).toMatchObject({ businessType: "dentist", location: "Tampa, FL", resultsLimit: 25, listId: "l1" })
})
