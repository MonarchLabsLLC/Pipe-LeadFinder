/**
 * @vitest-environment happy-dom
 *
 * Sending a message to the agent costs credits. Clicking an example used to
 * send it straight away; it must only fill the box.
 */
import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { AGENT_CATEGORIES, AgentWelcome } from "./agent-welcome"

vi.mock("@/lib/localization/account-provider", () => ({
  useFeatureCopy: () => (text: string) => text,
  useFormattingLocale: () => "en",
}))

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let root: Root
const onSend = vi.fn(async () => true)

const button = (text: string) =>
  [...host.querySelectorAll("button")].find((b) => b.textContent?.trim() === text)!
const box = () => host.querySelector("textarea")!

beforeEach(() => {
  onSend.mockClear()
  host = document.body.appendChild(document.createElement("div"))
  root = createRoot(host)
  act(() => root.render(<AgentWelcome onSend={onSend} threads={[]} onOpenThread={vi.fn()} busy={false} />))
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

it("shows no examples until a starting point is picked", () => {
  for (const category of AGENT_CATEGORIES)
    for (const prompt of category.prompts) expect(host.textContent).not.toContain(prompt)
})

it("puts an example in the box and sends nothing until send is pressed", async () => {
  const [category] = AGENT_CATEGORIES
  const example = category.prompts[0]
  act(() => button(category.label).click())
  act(() => button(example).click())
  expect(box().value).toBe(example)
  expect(onSend).not.toHaveBeenCalled()

  await act(async () => host.querySelector<HTMLButtonElement>('button[aria-label="Send message"]')!.click())
  expect(onSend).toHaveBeenCalledTimes(1)
})

it.each(AGENT_CATEGORIES)("never sends an example from $label", (category) => {
  act(() => button(category.label).click())
  for (const prompt of category.prompts) {
    act(() => button(prompt).click())
    expect(box().value).toBe(prompt)
  }
  expect(onSend).not.toHaveBeenCalled()
})
