"use client"

import { useFeatureCopy, useFormattingLocale } from "@/lib/localization/account-provider";
import { useState, type ReactNode } from "react"
import { Building2, ChevronDown, MapPin, PencilLine, Star, Users, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatRelativeTime } from "@/lib/search-summary"
import type { AgentThread } from "./agent-api"
import { AgentComposer } from "./agent-composer"
import { useAgentAttachments } from "./agent-attachments"

type Category = {
  id: string
  label: string
  icon: LucideIcon
  lead: string
  placeholder: string
  prompts: string[]
}

export const AGENT_CATEGORIES: Category[] = [
  {
    id: "people",
    label: "Find people",
    icon: Users,
    lead: "Find people",
    placeholder: "e.g. marketing directors at SaaS companies in Texas",
    prompts: [
      "Heads of sales at fintech startups in New York",
      "HR managers at companies with 200–1,000 employees in Chicago",
      "Owners of marketing agencies in Florida",
    ],
  },
  {
    id: "local",
    label: "Find local businesses",
    icon: MapPin,
    lead: "Find local businesses",
    placeholder: "e.g. dentists in Tampa, FL",
    prompts: ["Dentists in Tampa, FL", "Gyms and fitness studios in Austin, TX", "Roofers near Denver, CO with a website"],
  },
  {
    id: "company",
    label: "Find companies",
    icon: Building2,
    lead: "Find companies",
    placeholder: "e.g. B2B SaaS companies using HubSpot, 11–50 employees",
    prompts: [
      "B2B SaaS companies that use HubSpot, 11–50 employees",
      "Logistics companies in Ohio",
      "Ecommerce brands on Shopify in California",
    ],
  },
  {
    id: "creators",
    label: "Find creators",
    icon: Star,
    lead: "Find creators",
    placeholder: "e.g. fitness creators on Instagram with 10k–100k followers",
    prompts: [
      "Fitness creators on Instagram with 10k–100k followers in the US",
      "Food creators on TikTok in London",
      "Tech reviewers on YouTube",
    ],
  },
]

/**
 * The Lead Finder front door for Pro Max: one big "Who do you want to find?"
 * box and four starting points. Examples appear once a starting point is
 * picked, and only fill the box: sending costs credits, so the person always
 * does that. `children` come next, then earlier chats behind one button.
 */
export function AgentWelcome({
  onSend,
  threads,
  onOpenThread,
  busy,
  error,
  children,
}: {
  onSend: (message: string, files?: File[]) => Promise<boolean>
  threads: AgentThread[]
  onOpenThread: (id: string) => void
  busy: boolean
  error?: string
  children?: ReactNode
}) {
  const regionalText = useFeatureCopy("agent");
  const locale = useFormattingLocale()
  const [text, setText] = useState("")
  const attachments = useAgentAttachments()
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const category = AGENT_CATEGORIES.find((c) => c.id === categoryId) ?? null
  const [showChats, setShowChats] = useState(false)

  async function submit(value: string, withFiles = false) {
    const trimmed = value.trim()
    const files = withFiles ? attachments.files.map((f) => f.file) : []
    if (!trimmed && !files.length) return
    const message = trimmed && category ? `${category.lead}: ${trimmed}` : trimmed
    if (await onSend(message, files)) {
      setText("")
      if (files.length) attachments.clear()
    }
  }

  function fillExample(prompt: string) {
    setText(prompt)
    document.getElementById("agent-hero-input")?.focus()
  }

  return (
    <section
      aria-labelledby="agent-welcome-title"
      className="relative isolate -mx-3 -mt-3 sm:-mx-4 sm:-mt-4 md:-mx-6 md:-mt-6 overflow-hidden px-4 pt-14 pb-10 sm:px-6 sm:pt-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_60%_at_50%_0%,color-mix(in_oklch,var(--primary)_16%,transparent),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(60%_55%_at_50%_10%,black,transparent)] bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:22px_22px] opacity-70"
      />
      <div className="mx-auto w-full max-w-3xl">
        <p className="mx-auto mb-4 flex w-fit items-center gap-2 rounded-full border bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur animate-in fade-in-0 slide-in-from-bottom-1">
          <span className="size-1.5 rounded-full bg-success" aria-hidden />{regionalText("Lead Finder agent · Pro Max")}</p>
        <h1
          id="agent-welcome-title"
          className="text-center text-3xl font-semibold tracking-tight text-balance text-foreground animate-in fade-in-0 slide-in-from-bottom-2 sm:text-5xl"
        >{regionalText("Who do you want to find?")}</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-balance text-muted-foreground animate-in fade-in-0 slide-in-from-bottom-2 sm:text-base">{regionalText("Describe them in your own words. I'll ask a quick question or two, then show you the search and its cost. Nothing runs until you approve.")}</p>

        <div className="mt-8 animate-in fade-in-0 slide-in-from-bottom-3 fill-mode-both [animation-delay:80ms]">
          <AgentComposer
            variant="hero"
            value={text}
            onChange={setText}
            onSubmit={() => void submit(text, true)}
            attachments={attachments}
            disabled={busy}
            pending={busy}
            placeholder={category ? regionalText(category.placeholder) : regionalText("e.g. dentists in Tampa who have an email address")}
            label={regionalText("Who do you want to find?")}
            footer={category ? <span className="font-medium text-primary">{regionalText(category.label)}</span> : null}
          />
        </div>

        <div
          role="group"
          aria-label={regionalText("What are you looking for?")}
          className="mt-4 flex flex-wrap justify-center gap-2 animate-in fade-in-0 fill-mode-both [animation-delay:140ms]"
        >
          {AGENT_CATEGORIES.map((c) => {
            const on = c.id === categoryId
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setCategoryId(on ? null : c.id)}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-base font-medium transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                  on
                    ? "border-foreground bg-foreground text-background shadow-sm"
                    : "bg-card text-foreground hover:border-foreground/40 hover:bg-accent"
                )}
              >
                <c.icon className="size-4" aria-hidden />
                {regionalText(c.label)}
              </button>
            )
          })}
        </div>

        {error ? (
          <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-center text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {category ? (
          <div className="mt-6">
            <p className="text-center text-base text-muted-foreground">{regionalText("Tap an example, then change it to fit your business. Nothing is sent until you press send.")}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {category.prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={busy}
                  onClick={() => fillExample(prompt)}
                  className="group flex min-h-16 items-start justify-between gap-2 rounded-xl border bg-card p-4 text-left text-base text-foreground transition-colors hover:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
                >
                  <span>{prompt}</span>
                  <PencilLine className="mt-1 size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {children ? <div className="mt-10 space-y-10">{children}</div> : null}

        {threads.length ? (
          <div className="mt-6">
            <button
              type="button"
              aria-expanded={showChats}
              onClick={() => setShowChats((open) => !open)}
              className="-mx-2 inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-base font-medium text-primary transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <ChevronDown className={cn("size-5 transition-transform duration-200", showChats && "rotate-180")} aria-hidden />
              {regionalText(showChats ? "Hide earlier chats" : "Go back to an earlier chat")}
            </button>
            {showChats ? (
              <ul className="mt-1 divide-y border-y">
                {threads.slice(0, 5).map((thread) => (
                  <li key={thread.id}>
                    <button
                      type="button"
                      onClick={() => onOpenThread(thread.id)}
                      className="flex min-h-14 w-full min-w-0 items-center gap-3 rounded-md py-2 text-left text-base transition-colors hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <span className="min-w-0 flex-1 truncate">{thread.title}</span>
                      {thread.updatedAt ? (
                        <span className="shrink-0 text-sm text-muted-foreground">
                          {formatRelativeTime(thread.updatedAt, new Date(), locale)}
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
