"use client"

/* eslint-disable react/no-unescaped-entities */

import { useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  BookOpen,
  Search,
  List,
  Sparkles,
  WandSparkles,
  Bot,
  Tags,
  Download,
  Megaphone,
  Webhook,
  Copy,
  LayoutGrid,
  Moon,
  Plug,
  X,
  CheckCircle2,
  Lightbulb,
  Target,
  Zap,
  Users,
  MapPin,
  Building2,
  Globe,
  Instagram,
  Mail,
  Phone,
  HelpCircle,
  Star,
  Clock,
  Filter,
  FileText,
  BrainCircuit,
  Radar,
  Send,
  Wallet,
} from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  CREDIT_COSTS,
  formatDisplayCredits,
  formatScaledCreditLabel,
  formatScaledCreditText,
  getScaledDisplayCredits,
} from "@/lib/pipeleads-credit-pricing"

// ─── Tip / Note / Warning callout boxes ──────────────────────────────────────

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
      <Lightbulb aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="min-w-0 text-sm text-muted-foreground [&_strong]:text-foreground">{children}</div>
    </div>
  )
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4">
      <HelpCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
      <div className="min-w-0 text-sm text-muted-foreground [&_strong]:text-foreground">{children}</div>
    </div>
  )
}

function Step({
  number,
  title,
  children,
}: {
  number: number
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-4">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
        {number}
      </div>
      <div className="flex-1 pt-0.5">
        <p className="mb-1 font-semibold text-foreground">{title}</p>
        <div className="text-sm leading-relaxed text-muted-foreground">{children}</div>
      </div>
    </div>
  )
}

const PEOPLE_SEARCH_CREDIT_LABEL = formatScaledCreditLabel(
  CREDIT_COSTS["search:people"],
  "contact"
)
const PEOPLE_SEARCH_CREDIT_TEXT = formatScaledCreditText(
  CREDIT_COSTS["search:people"],
  "contact"
)
const LOCAL_SEARCH_CREDIT_LABEL = formatScaledCreditLabel(
  CREDIT_COSTS["search:local"],
  "business"
)
const LOCAL_SEARCH_CREDIT_TEXT = formatScaledCreditText(
  CREDIT_COSTS["search:local"],
  "business"
)
const COMPANY_SEARCH_CREDIT_LABEL = formatScaledCreditLabel(
  CREDIT_COSTS["search:company"],
  "company"
)
const DOMAIN_SEARCH_CREDIT_LABEL = formatScaledCreditLabel(
  CREDIT_COSTS["search:domain"],
  "contact"
)
const DOMAIN_SEVEN_CONTACTS_CREDITS = formatDisplayCredits(
  getScaledDisplayCredits(CREDIT_COSTS["search:domain"]) * 7
)
const INFLUENCER_SEARCH_CREDIT_LABEL = formatScaledCreditLabel(
  CREDIT_COSTS["search:influencer"],
  "profile"
)
const ENRICH_EMAIL_CREDIT_TEXT = formatScaledCreditText(
  CREDIT_COSTS["enrich:email"],
  "profile"
)
const ENRICH_EMAIL_CREDIT_LABEL = formatScaledCreditLabel(
  CREDIT_COSTS["enrich:email"],
  "lead"
)
const ENRICH_PHONE_CREDIT_LABEL = formatScaledCreditLabel(
  CREDIT_COSTS["enrich:phone"],
  "lead"
)

// ─── Guide search index ───────────────────────────────────────────────────────
// Every topic the guide covers, with the tab (and sub-tab) that holds it, so the
// search box can jump straight to the right place.

type GuideTopic = { title: string; keywords: string; tab: string; sub?: string }

const GUIDE_TOPICS: GuideTopic[] = [
  { title: "What's New", keywords: "new release updates changes latest", tab: "whats-new" },
  { title: "Welcome to PipeLeads", keywords: "overview introduction start what is", tab: "getting-started", sub: "overview" },
  { title: "Getting around: sidebar, header and account menu", keywords: "dashboard navigation sidebar menu header client services suite apps crm projectbaser calendarbug invoicer docsigner breadcrumb search palette", tab: "getting-started", sub: "dashboard" },
  { title: "Credits, prices and the Credit Wallet", keywords: "credits balance buy top up wallet cost price billing low amber red", tab: "getting-started", sub: "credits" },
  { title: "Lead sources: Apify, Firecrawl and treg", keywords: "lead sources apify firecrawl treg providers email finder phone finder data source switch", tab: "getting-started", sub: "credits" },
  { title: "The five search types", keywords: "search types cards list people local company domain influencer", tab: "lead-search", sub: "search-types" },
  { title: "Talk to the Pro Max agent", keywords: "agent pro max chat conversation approval card approve reject ask", tab: "lead-search", sub: "agent" },
  { title: "Describe who you want, examples and recent searches", keywords: "describe set up my search examples try recent searches run again auto-named list cost estimate", tab: "lead-search", sub: "welcome" },
  { title: "People Search", keywords: "people linkedin job title advanced filters", tab: "lead-search", sub: "people" },
  { title: "Local Search", keywords: "local business google maps city business type", tab: "lead-search", sub: "local" },
  { title: "Company and Domain Search", keywords: "company domain website accounts contacts at a company", tab: "lead-search", sub: "company-domain" },
  { title: "Influencer Search", keywords: "influencer instagram tiktok youtube creators followers", tab: "lead-search", sub: "influencer" },
  { title: "Viewing your results table", keywords: "saved lists results table columns email badge lead score", tab: "saved-lists", sub: "viewing-results" },
  { title: "Managing leads and bulk actions", keywords: "action bar bulk select copy move remove label scalemail csv webhook send export score enrich", tab: "saved-lists", sub: "managing-leads" },
  { title: "Search history, Run again and weekly schedules", keywords: "history rerun run again weekly schedule", tab: "saved-lists", sub: "history" },
  { title: "What is data enrichment?", keywords: "enrichment enrich contact details", tab: "enrichment", sub: "what-is-enrichment" },
  { title: "Email enrichment", keywords: "add email find email bulk data enrichment", tab: "enrichment", sub: "email-enrichment" },
  { title: "Phone enrichment", keywords: "phone get phone numbers mobile", tab: "enrichment", sub: "phone-enrichment" },
  { title: "Knowledge Base", keywords: "business profile data sources website crawl pdf text q&a", tab: "ai-tools", sub: "knowledge-base" },
  { title: "AI Assistant and prompt templates", keywords: "ai assistant direct message summary subject line intro custom prompt library template", tab: "ai-tools", sub: "ai-assistant" },
  { title: "AI Agents (scheduled prospecting)", keywords: "ai agent automation schedule daily weekly monthly webhook draft active paused", tab: "ai-tools", sub: "ai-agents" },
  { title: "Custom labels", keywords: "labels tags called messaged emailed", tab: "labels-export", sub: "labels" },
  { title: "Exporting to CSV", keywords: "export csv download spreadsheet", tab: "labels-export", sub: "export" },
  { title: "Send leads to PipeLeads CRM or MailBaser", keywords: "send to pipeleads crm mailbaser handoff deal pipeline stage tags", tab: "labels-export", sub: "send-to" },
  { title: "Webhook integrations", keywords: "integrations webhook https signing secret zapier make", tab: "account-help", sub: "integrations" },
  { title: "Superpowers, Claude, Codex and saved-lead automations", keywords: "superpowers claude codex cursor clickcampaigns mcp automations workflow trigger", tab: "account-help", sub: "superpowers" },
  { title: "Theme, account and signing in", keywords: "theme dark light system log out sign in keycloak access denied account", tab: "account-help", sub: "account" },
  { title: "Frequently asked questions", keywords: "faq questions help support troubleshooting", tab: "account-help", sub: "faq" },
]

// ─── What's New and FAQ content ───────────────────────────────────────────────

type WhatsNewEntry = { date: string; title: string; body: string; tab?: string; sub?: string }

const WHATS_NEW: WhatsNewEntry[] = [
  {
    date: "Dec 5, 2026",
    title: "treg joins your lead sources",
    body: "treg checks many email and phone providers in turn, so more of your leads come back with contact details. It can also run People and Domain searches from a plain description when Apify is off. You pay only for what it finds.",
    tab: "getting-started",
    sub: "credits",
  },
  {
    date: "Sep 28, 2026",
    title: "A fuller User Guide",
    body: "This guide now has What's New, a search box that jumps straight to any topic, a guide to selecting leads in bulk, and a new Integrations, Settings & FAQ section.",
  },
  {
    date: "Sep 27, 2026",
    title: "Client Services Suite in the sidebar",
    body: "All six suite apps — PipeLeads CRM, Lead Finder, ProjectBaser, CalendarBug, Invoicer and DocSigner — now sit together in one Client Services Suite section at the top of the sidebar. Fold it away with one click; your choice is remembered.",
    tab: "getting-started",
    sub: "dashboard",
  },
  {
    date: "Sep 25, 2026",
    title: "Lead Finder in Claude, Codex and Cursor",
    body: "With ScalePlus Superpowers your AI assistant can find your lists, prepare searches, enrichment, scoring and CRM sends, and check your credits. Everything that costs credits or changes data waits for your approval.",
    tab: "account-help",
    sub: "superpowers",
  },
  {
    date: "Sep 24, 2026",
    title: "Talk to the Lead Finder agent (Pro Max)",
    body: "New Search opens on a “Who do you want to find?” box. Say it in your own words, answer a quick question or two, and approve the card before anything runs. The Agent button in the header opens the same conversation on any page.",
    tab: "lead-search",
    sub: "agent",
  },
  {
    date: "Sep 24, 2026",
    title: "Easier searching",
    body: "Describe who you want and we fill in the right search form, try a ready-made example, see the most a search can cost before you run it, let lists name themselves, and pick up recent searches with Open list or Run again.",
    tab: "lead-search",
    sub: "welcome",
  },
  {
    date: "Sep 24, 2026",
    title: "One-click Add to PipeLeads and MailBaser",
    body: "Send leads to your PipeLeads CRM (optionally with a deal and tags) or to MailBaser lists and tags from the Send to column or the bulk actions bar.",
    tab: "labels-export",
    sub: "send-to",
  },
  {
    date: "Sep 24, 2026",
    title: "Live credits in your account row, clearer email badges",
    body: "Your balance now lives under your name at the bottom of the sidebar and turns amber when low and red when empty. Each lead has one AI menu, and email badges read Email found, Possible email or No email.",
    tab: "getting-started",
    sub: "credits",
  },
  {
    date: "Sep 24, 2026",
    title: "The PipeLeads look, in light and dark",
    body: "Lead Finder now shares the PipeLeads CRM and ProjectBaser design, with a light and a dark theme.",
    tab: "account-help",
    sub: "account",
  },
  {
    date: "Sep 16, 2026",
    title: "Team workspaces",
    body: "Teammates invited to your Scale Plus team workspace can work with your Lead Finder lists. Some owner-only actions, such as Run again and sending to PipeLeads or MailBaser, stay with the workspace owner.",
  },
  {
    date: "Sep 5, 2026",
    title: "Saved-lead automations",
    body: "Scale Plus workflows can start when a saved prospect is added to one of your lists or gets a label, and can apply one of your labels.",
    tab: "account-help",
    sub: "superpowers",
  },
]

const FAQ = [
  {
    q: "How do I add more credits?",
    a: "Click your name at the bottom-left of the sidebar and choose Open Credit Wallet. Buy credits there and your balance in Lead Finder updates by itself.",
  },
  {
    q: "Am I charged if a search finds nothing?",
    a: "No. Searches are charged per result found, and email or phone lookups are charged only when something is found. Local searches are free for businesses with no email.",
  },
  {
    q: "Why did my search return zero results?",
    a: "Usually there are too many filters. Start with a broader description and location, then add filters after you see the first results.",
  },
  {
    q: "How do I find someone's email address?",
    a: "Open the list and click Add Email next to the lead, tick several leads and click Email in the bulk bar, or click Data Enrichment to look up every lead missing an email.",
  },
  {
    q: "Are the email addresses verified?",
    a: "Not yet. Email found means we found an address; Possible email means it was guessed from the company website or found by treg's email providers. Treat both as unverified.",
  },
  {
    q: "Can I export my leads?",
    a: "Yes. Click Export CSV above any list for the whole list, or select leads and click ScaleMail CSV. Exports are free.",
  },
  {
    q: "Why don't I see the Talk to the agent box?",
    a: "The agent is part of Pro Max. Without it you still have Describe who you want and every search form, plus a card with an upgrade link.",
  },
  {
    q: "Why are the PipeLeads and MailBaser buttons missing?",
    a: "They appear only when your account is connected to those apps, and only for the workspace owner. Inside a shared team workspace they are hidden.",
  },
  {
    q: "A search says Running. What should I do?",
    a: "Give it a minute. Results land in the list on their own; open History to check the status.",
  },
]

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TutorialsPage() {
  const [activeTab, setActiveTab] = useState("whats-new")
  const [activeSubTab, setActiveSubTab] = useState<Record<string, string>>({
    "getting-started": "overview",
    "lead-search": "search-types",
    "saved-lists": "viewing-results",
    "enrichment": "what-is-enrichment",
    "ai-tools": "knowledge-base",
    "labels-export": "labels",
    "account-help": "account",
  })
  const [query, setQuery] = useState("")

  function subTab(main: string, value: string) {
    setActiveSubTab((prev) => ({ ...prev, [main]: value }))
  }

  const trimmedQuery = query.trim().toLowerCase()
  const searchResults = trimmedQuery
    ? GUIDE_TOPICS.filter((topic) =>
        trimmedQuery
          .split(/\s+/)
          .every((word) => `${topic.title} ${topic.keywords}`.toLowerCase().includes(word))
      ).slice(0, 8)
    : []

  function openTopic(topic: GuideTopic) {
    setActiveTab(topic.tab)
    if (topic.sub) subTab(topic.tab, topic.sub)
    setQuery("")
    document.getElementById("guide-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const categories = [
    { id: "whats-new", label: "What's New", icon: Megaphone },
    { id: "getting-started", label: "Getting Started", icon: BookOpen },
    { id: "lead-search", label: "Lead Search", icon: Search },
    { id: "saved-lists", label: "Saved Lists", icon: List },
    { id: "enrichment", label: "Data Enrichment", icon: Sparkles },
    { id: "ai-tools", label: "AI Tools", icon: Bot },
    { id: "labels-export", label: "Labels, Export & Send", icon: Tags },
    { id: "account-help", label: "Integrations, Settings & FAQ", icon: Plug },
  ]

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        title="User Guide & Tutorials"
        description="Everything you need to find, enrich, and connect with your ideal leads in PipeLeads Lead Finder"
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/lead-search/new-search">
                <ArrowLeft aria-hidden="true" className="size-4" />
                Back to search
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/resources/support">
                <HelpCircle aria-hidden="true" className="size-4" />
                Support Center
              </Link>
            </Button>
          </>
        }
      />

      {/* Documentation search */}
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && searchResults[0]) openTopic(searchResults[0])
            if (event.key === "Escape") setQuery("")
          }}
          placeholder="Search the guide — try “export”, “credits” or “webhook”"
          aria-label="Search the user guide"
          className="h-11 pr-10 pl-9"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-sm text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
        {trimmedQuery && (
          <div className="mt-2 rounded-xl border bg-card p-1.5" role="region" aria-label="Search results">
            {searchResults.length === 0 ? (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                No topics match “{query.trim()}”. Try a simpler word, or open the{" "}
                <Link href="/resources/support" className="text-primary hover:underline">
                  Support Center
                </Link>
                .
              </p>
            ) : (
              <ul>
                {searchResults.map((topic) => (
                  <li key={topic.title}>
                    <button
                      type="button"
                      onClick={() => openTopic(topic)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm",
                        "hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                      )}
                    >
                      <span className="font-medium">{topic.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {categories.find((c) => c.id === topic.tab)?.label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Two-level Tabs */}
      <Tabs id="guide-tabs" value={activeTab} onValueChange={setActiveTab} className="scroll-mt-4 space-y-6">
        {/* Level 1 — Category tabs */}
        <div className="-mx-1 overflow-x-auto px-1">
          <TabsList className="flex h-auto w-max group-data-[orientation=horizontal]/tabs:h-auto gap-1 rounded-xl border bg-card p-1.5">
            {categories.map((cat) => (
              <TabsTrigger
                key={cat.id}
                value={cat.id}
                className="h-auto flex-none gap-2 rounded-lg border-0 px-4 py-2.5 text-sm font-medium text-muted-foreground shadow-none hover:bg-muted hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground"
              >
                <cat.icon aria-hidden="true" className="size-4" />
                <span>{cat.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* ── GETTING STARTED ─────────────────────────────────────────────── */}
        <TabsContent value="getting-started" className="space-y-4">
          <Tabs
            value={activeSubTab["getting-started"]}
            onValueChange={(v) => subTab("getting-started", v)}
          >
            <TabsList className="mb-6 h-auto w-full justify-start group-data-[orientation=horizontal]/tabs:h-auto gap-1 overflow-x-auto rounded-none bg-transparent p-0 shadow-[inset_0_-1px_0_var(--border)]">
              {[
                { value: "overview", label: "Overview" },
                { value: "dashboard", label: "Your Dashboard" },
                { value: "credits", label: "Credits" },
              ].map((t) => (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground shadow-none hover:border-muted-foreground/30 hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-primary dark:data-[state=active]:bg-transparent"
                >
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Radar className="h-5 w-5 text-primary" />
                    Welcome to PipeLeads
                  </CardTitle>
                  <CardDescription>
                    Your all-in-one AI platform for finding and connecting with your ideal customers
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    PipeLeads helps you find the right people to reach out to—whether that's
                    local business owners, professionals on LinkedIn, social media influencers,
                    or every contact at a specific company. Instead of spending hours manually
                    researching prospects, you describe who you're looking for and our system
                    finds them for you, complete with contact information.
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Think of it like having a research assistant who never sleeps. You tell them
                    "find me dentists in Boca Raton who might need marketing help," and a few
                    minutes later you have a list of contacts with names, job titles, email
                    addresses, and LinkedIn profiles—ready for your outreach campaign.
                  </p>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      {
                        icon: Search,
                        title: "5 Search Types",
                        desc: "Find people, local businesses, companies, domain contacts, or influencers",
                      },
                      {
                        icon: Mail,
                        title: "Email & Phone Enrichment",
                        desc: "Add missing contact details to leads after your initial search",
                      },
                      {
                        icon: Bot,
                        title: "AI-Powered Outreach",
                        desc: "Generate personalized messages, subject lines, and prospect summaries",
                      },
                      {
                        icon: Download,
                        title: "Export to CSV",
                        desc: "Take your leads into any email or CRM tool you already use",
                      },
                    ].map((item) => (
                      <div key={item.title} className="flex gap-3 p-3 rounded-lg border bg-card">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <item.icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{item.title}</p>
                          <p className="text-xs text-muted-foreground">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Tip>
                    <strong>New here?</strong> The fastest way to get value is to run a
                    Local Search first. It's the simplest search type—just a business type
                    and a city—and you'll have a list of warm leads in under two minutes.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="dashboard" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Your Dashboard at a Glance</CardTitle>
                  <CardDescription>
                    Here's what you'll see every time you log in and where everything lives
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">
                    Lead Finder uses the same frame as the rest of the PipeLeads family, so the
                    sidebar and header work the same in every app. The left sidebar is your main
                    navigation. Here's a quick tour, from top to bottom:
                  </p>

                  <div className="space-y-4">
                    {[
                      {
                        icon: LayoutGrid,
                        label: "Client Services Suite",
                        desc: "All six suite apps in one fixed order: PipeLeads CRM, Lead Finder (bold with a dot while you're here), ProjectBaser, CalendarBug, Invoicer and DocSigner. Click another app to open it in the same tab. Click the dark \"Client Services Suite\" band to fold the section away; your choice is remembered.",
                      },
                      {
                        icon: Search,
                        label: "Lead Search",
                        desc: "New Search, Saved Lists and Custom Labels. You'll spend most of your time in here.",
                      },
                      {
                        icon: Lightbulb,
                        label: "AI Tools",
                        desc: "Your Knowledge Base (where you store your business info), the AI Assistant (prompt templates for personalized outreach) and AI Agents (saved searches that run on a schedule).",
                      },
                      {
                        icon: HelpCircle,
                        label: "Resources",
                        desc: "Integrations (webhooks), Support and this User Guide.",
                      },
                      {
                        icon: Wallet,
                        label: "Your account row",
                        desc: "Pinned at the bottom of the sidebar: your avatar, your name and your live credit balance. Click it for usage, prices, the Credit Wallet, Integrations, Theme, Help & Tutorials, Support and Log out.",
                      },
                      {
                        icon: Search,
                        label: "The header",
                        desc: "Shows where you are (for example Lead Search › Saved Lists), a Search box (press ⌘K or Ctrl+K) that jumps to any page or PipeLeads app, the ScalePlus Apps launcher, the Agent button, the light/dark toggle and your avatar menu.",
                      },
                    ].map((item) => (
                      <div key={item.label} className="flex gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                          <item.icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{item.label}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Note>
                    Your credit balance sits under your name in the <strong>account row</strong> at
                    the bottom-left of the sidebar. Each search and enrichment action uses credits.
                    Click your name and choose <strong>Open Credit Wallet</strong> to buy more.
                  </Note>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">Quick-start checklist:</p>
                    <div className="space-y-2">
                      {[
                        "Fill in your Knowledge Base with your business details",
                        "Run your first search (try Local Search for the easiest start)",
                        "Open your saved list and review the results",
                        "Try the AI Assistant to generate a personalized message for one lead",
                        "Export your list to CSV when you're ready to start outreach",
                      ].map((item, i) => (
                        <div key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="credits" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>How Credits Work</CardTitle>
                  <CardDescription>
                    Credits are the currency of PipeLeads—here's exactly what they cost
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">
                    Every time PipeLeads finds you a new lead or enriches contact data, it
                    uses a small number of credits. Your current price is shown in the app
                    before you begin, and enrichment is charged only when contact data is found.
                  </p>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left pb-2 font-semibold">Action</th>
                          <th className="text-right pb-2 font-semibold">Credits Used</th>
                          <th className="text-right pb-2 font-semibold text-muted-foreground">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {[
                          ["People Search (per contact)", PEOPLE_SEARCH_CREDIT_LABEL, "LinkedIn-sourced professional profiles"],
                          ["Local Search (per business)", LOCAL_SEARCH_CREDIT_LABEL, "Free if no email found"],
                          ["Company Search (per company)", COMPANY_SEARCH_CREDIT_LABEL, "Business profile data"],
                          ["Domain Search (per contact)", DOMAIN_SEARCH_CREDIT_LABEL, "All contacts at one company"],
                          ["Influencer Search (per profile)", INFLUENCER_SEARCH_CREDIT_LABEL, `Email enrichment: ${ENRICH_EMAIL_CREDIT_TEXT} when found`],
                          ["Email Enrichment", ENRICH_EMAIL_CREDIT_LABEL, "Charged only when contact info is found"],
                          ["Phone Enrichment", ENRICH_PHONE_CREDIT_LABEL, "Charged only when contact info is found"],
                          ["treg: person, email or phone", "varies", "Twice what treg charges us, only when found"],
                          ["AI Actions (messages, etc.)", "usage-based", "Regular AI credits by token usage"],
                          ["CSV Export", "0", "Always free"],
                        ].map(([action, cost, note]) => (
                          <tr key={action}>
                            <td className="py-2">{action}</td>
                            <td className="py-2 text-right font-medium">{cost}</td>
                            <td className="py-2 text-right text-xs text-muted-foreground">{note}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <Tip>
                    <strong>Save credits:</strong> Run a Local Search first to validate your
                    target market before spending {PEOPLE_SEARCH_CREDIT_TEXT} on a People Search.
                    Local searches are the most affordable way to test a new niche or city.
                  </Tip>

                  <p className="text-sm text-muted-foreground">
                    Your live credit balance is always visible under your name at the
                    bottom-left of the sidebar. If it runs out, searches and enrichment pause
                    until you add more credits.
                  </p>

                  <p className="text-sm text-muted-foreground">
                    To buy more credits, click your name at the bottom-left and choose{" "}
                    <strong>Open Credit Wallet</strong> — it links directly to{" "}
                    <a
                      href="https://credits.scaleplus.gg/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      credits.scaleplus.gg
                    </a>{" "}
                    where you can purchase more.
                  </p>
                </CardContent>
              </Card>

              {/* ── Lead sources ── */}
              <Card>
                <CardHeader>
                  <CardTitle>Lead Sources: Apify, Firecrawl and treg</CardTitle>
                  <CardDescription>
                    Choose which data sources find your leads and fill in missing contacts
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Click <strong>Lead sources</strong> in the header to turn each source on or
                    off. All three start on, and each one only fills what the others missed.
                  </p>
                  <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
                    <li>
                      <strong>Apify</strong> runs your People, Local, Company, Domain and
                      Influencer searches.
                    </li>
                    <li>
                      <strong>Firecrawl</strong> reads each company&apos;s website for an email and a
                      few facts, and looks up a work email Apify missed.
                    </li>
                    <li>
                      <strong>treg</strong> checks many email and phone providers in turn for
                      contacts that are still missing. With Apify off, People and Domain searches
                      run on treg from your plain description.
                    </li>
                  </ul>
                  <p className="text-sm text-muted-foreground">
                    treg is priced at twice what it charges us, and only for a lead, email or
                    phone it finds. An email from treg shows
                    as <strong>Possible email</strong> until you verify it.
                  </p>
                  <Tip>
                    <strong>Before you send:</strong> verify a treg email before you add it to a
                    campaign. A found email is the provider&apos;s best match, not a confirmed one.
                  </Tip>
                </CardContent>
              </Card>

              {/* ── Your account and credits ── */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet aria-hidden="true" className="h-5 w-5 text-primary" />
                    Your Account &amp; Credits
                  </CardTitle>
                  <CardDescription>
                    Your balance, always in view and never in the way
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">
                    The account row at the bottom-left of the sidebar shows your name and, under
                    it, your live balance, for example <strong>273,281 credits</strong>. With the
                    sidebar collapsed to icons, point at your avatar to see the balance. On a
                    phone the balance also shows as a small chip in the header; tap it to open
                    the menu.
                  </p>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    {[
                      ["Grey", "All good. Plenty of credits for your next searches."],
                      ["Amber", "Running low: less than a 25-result People search at today's price."],
                      ["Red", "Out of credits. Searches and enrichment pause until you top up."],
                    ].map(([state, desc]) => (
                      <div key={state} className="flex gap-2">
                        <span className="w-16 shrink-0 font-medium text-foreground">{state}</span>
                        <span>{desc}</span>
                      </div>
                    ))}
                  </div>
                  <Tip>
                    <strong>Click your name</strong> (or Tab to it and press Enter) to open the
                    account menu: credits remaining, the credits you've used,{" "}
                    <strong>What things cost</strong> (the price per result for each search
                    type), an <strong>Open Credit Wallet</strong> button, then Integrations,
                    Theme, Help &amp; Tutorials, Support and Log out. You're only charged for
                    results we find.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* ── LEAD SEARCH ─────────────────────────────────────────────────── */}
        <TabsContent value="lead-search" className="space-y-4">
          <Tabs
            value={activeSubTab["lead-search"]}
            onValueChange={(v) => subTab("lead-search", v)}
          >
            <TabsList className="mb-6 h-auto w-full justify-start group-data-[orientation=horizontal]/tabs:h-auto gap-1 overflow-x-auto rounded-none bg-transparent p-0 shadow-[inset_0_-1px_0_var(--border)]">
              {[
                { value: "search-types", label: "Search Types" },
                { value: "agent", label: "Talk to the agent" },
                { value: "welcome", label: "Describe & Examples" },
                { value: "people", label: "People Search" },
                { value: "local", label: "Local Search" },
                { value: "company-domain", label: "Company & Domain" },
                { value: "influencer", label: "Influencer" },
              ].map((t) => (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground shadow-none hover:border-muted-foreground/30 hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-primary dark:data-[state=active]:bg-transparent"
                >
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* ── The Lead Finder agent (Pro Max) ── */}
            <TabsContent value="agent" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    Talk to the Lead Finder agent
                  </CardTitle>
                  <CardDescription>
                    Pro Max: say who you want in your own words; approve each step
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    With Pro Max, <strong>Lead Search → New Search</strong> opens on
                    "Who do you want to find?". Type who you're after, or tap{" "}
                    <strong>Find people</strong>, <strong>Find local businesses</strong>,{" "}
                    <strong>Find companies</strong> or <strong>Find creators</strong> first. The
                    same conversation opens from <strong>Agent</strong> in the header on any page.
                  </p>
                  <div className="space-y-4">
                    <Step number={1} title="Describe who you want">
                      For example "dentists in Tampa, I need their emails" or "HR managers in
                      Chicago, 10 results".
                    </Step>
                    <Step number={2} title="Answer a quick question or two">
                      If something is missing — the city, how many results, which list — the agent
                      asks with tap-to-answer buttons. Tap one, or choose{" "}
                      <strong>Something else</strong> and type your own answer.
                    </Step>
                    <Step number={3} title="Review the approval card">
                      The card shows the search type, the criteria, the most it can cost and the
                      list it saves to (a new list is marked <strong>New</strong>). Press{" "}
                      <strong>Approve &amp; run</strong>, <strong>Edit</strong> to open the search
                      form already filled in, or <strong>Reject</strong>.
                    </Step>
                    <Step number={4} title="See the results and keep going">
                      When the search finishes, a results card shows how many leads were found,
                      how many have an email or phone, and a few examples. Tap{" "}
                      <strong>Open list</strong>, or a next step such as{" "}
                      <strong>Enrich the ones without email</strong>,{" "}
                      <strong>Score them</strong> or <strong>Send to PipeLeads CRM</strong>.
                    </Step>
                  </div>
                  <Tip>
                    You can also ask it to apply or remove a label, give you the CSV export link,
                    add leads to a MailBaser list, run a recent search again, tell you your credit
                    balance, or save a search as a daily, weekly or monthly AI Agent.
                  </Tip>
                  <Note>
                    Nothing that costs credits or changes your data happens until you approve its
                    card. The conversation itself uses a small amount of AI credits. Without Pro
                    Max you keep "Describe who you want" and see a link to upgrade.
                  </Note>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── New Search page: describe box, examples, recent searches ── */}
            <TabsContent value="welcome" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <WandSparkles className="h-5 w-5 text-primary" />
                    Describe who you want
                  </CardTitle>
                  <CardDescription>
                    The fastest way to start: say it in your own words and we set up the search for you
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-4">
                    <Step number={1} title="Type a sentence">
                      At the top of <strong>Lead Search → New Search</strong>, type who you're looking
                      for — for example "dentists in Tampa, FL", "marketing directors at SaaS companies
                      in Texas" or "people who work at acme.com" — and click{" "}
                      <strong>Set up my search</strong>.
                    </Step>
                    <Step number={2} title="Check what we picked">
                      We choose the matching search, open its form already filled in, and tell you why
                      in one line ("We picked Local search because you described businesses in a
                      place"). If it's not what you meant, click{" "}
                      <strong>Not right? Choose another search</strong>.
                    </Step>
                    <Step number={3} title="Review, then run">
                      Nothing runs until you click <strong>Continue</strong>. Change any field first — we
                      only fill in what you actually said.
                    </Step>
                  </div>
                  <Note>
                    Reading your description uses a small amount of AI credits, like the other AI
                    tools. If we can't tell what you mean, we say so and you can rephrase or pick a
                    search yourself — nothing else is charged.
                  </Note>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    Examples, lists and cost
                  </CardTitle>
                  <CardDescription>What the search cards and forms now show you before you spend anything</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground">
                  <p>
                    <strong>Search cards.</strong> Each card says what it finds, who it's best for, what
                    you get back and its price per result. Click a <strong>Try "…"</strong> example to
                    open that search already filled in.
                  </p>
                  <p>
                    <strong>No list to make first.</strong> "Save results to" starts on{" "}
                    <strong>New list (auto-named)</strong>. When you run the search we create a list
                    named from your criteria and the date, like "Dentist – Tampa, FL – Sep 24". You
                    can still pick one of your existing lists of the same search type, or choose{" "}
                    <strong>New list with my own name</strong>.
                  </p>
                  <p>
                    <strong>Cost before you search.</strong> Under the Continue button you'll see the
                    most a search can cost, for example "Up to 25 results × 50 credits = 1,250
                    credits". You're only charged for results we actually find. If that's more than
                    your balance, a note links to your Credit Wallet.
                  </p>
                  <p>
                    <strong>Pick up where you left off.</strong> Below the cards you'll find your last
                    six searches with how many results each found. Click <strong>Open list</strong>{" "}
                    to see the leads, or <strong>Run again</strong> to repeat the same search into the
                    same list (it's charged like a new search).
                  </p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="search-types" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Search className="h-5 w-5 text-primary" />
                    Choosing the Right Search Type
                  </CardTitle>
                  <CardDescription>
                    PipeLeads has five ways to find leads — each one is designed for a different goal
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    When you click <strong>Lead Search → New Search</strong>, you can describe who
                    you want in your own words (see <strong>Describe &amp; Examples</strong>) or pick
                    one of five search cards. Click a card to select it — you'll see a checkmark
                    appear — then fill in the form that appears below and click{" "}
                    <strong>→ Continue</strong>.
                  </p>

                  <div className="space-y-3">
                    {[
                      {
                        icon: Users,
                        label: "People Search",
                        cost: PEOPLE_SEARCH_CREDIT_LABEL,
                        desc: "Find specific professionals on LinkedIn by role, industry, location, and 15+ advanced filters. Best when you know exactly who you're targeting (e.g., \"Marketing Directors at SaaS companies in Austin\").",
                        best: "B2B outreach, recruiting, partnership development",
                      },
                      {
                        icon: MapPin,
                        label: "Local Search",
                        cost: LOCAL_SEARCH_CREDIT_LABEL,
                        desc: "Find local businesses by type and city. Just type a business category (like \"Dentist\" or \"Hair Salon\") and a location. Free if no email is found for a business.",
                        best: "Local lead generation, service businesses, community marketing",
                      },
                      {
                        icon: Building2,
                        label: "Company Search",
                        cost: COMPANY_SEARCH_CREDIT_LABEL,
                        desc: "Find companies rather than individuals. Filter by industry, size, technology stack, revenue, and more. Good for building a target account list.",
                        best: "Account-based marketing, enterprise sales prospecting",
                      },
                      {
                        icon: Globe,
                        label: "Domain Search",
                        cost: DOMAIN_SEARCH_CREDIT_LABEL,
                        desc: "Enter a company name or website (e.g., \"amazon.com\") and get all publicly available email contacts at that company. Great for when you already know which company you want to target.",
                        best: "Targeted outreach to a specific company",
                      },
                      {
                        icon: Instagram,
                        label: "Influencer Search",
                        cost: INFLUENCER_SEARCH_CREDIT_LABEL,
                        desc: `Find influencers on Instagram, TikTok, or YouTube. Filter by follower count, engagement rate, niche, language, and more. Add email enrichment for ${ENRICH_EMAIL_CREDIT_TEXT} when found.`,
                        best: "Influencer marketing campaigns, partnership outreach",
                      },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg border p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-semibold text-sm">
                            <item.icon className="h-4 w-4 text-primary" />
                            {item.label}
                          </div>
                          <span className="text-xs bg-muted px-2 py-0.5 rounded-full font-medium">
                            {item.cost}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                        <p className="text-xs text-primary/80">
                          <strong>Best for:</strong> {item.best}
                        </p>
                      </div>
                    ))}
                  </div>

                  <Note>
                    Every search saves leads to a <strong>list</strong>. By default we create a new
                    list named after your search, or you can pick an existing one. This lets you keep
                    different campaigns organized in separate lists. Your credit balance is
                    checked before every search — if it's negative, the search won't run
                    until you add more credits.
                  </Note>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="people" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    People Search
                  </CardTitle>
                  <CardDescription>
                    Find specific professionals on LinkedIn with powerful filtering
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    The People Search is the most detailed search in PipeLeads. It searches
                    LinkedIn's professional database, so you'll get results with full professional
                    profiles—job title, company, location, and often an email address.
                  </p>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">How to run a People Search:</p>
                    <div className="space-y-4">
                      <Step number={1} title="Select People Search">
                        On the New Search page, click the <strong>People Search</strong> card.
                        You'll see a checkmark appear on it, and the search form will open below.
                      </Step>
                      <Step number={2} title="Enter a Description">
                        In the <strong>Description</strong> field, describe the type of person
                        you're looking for. Examples: "Web Designer", "HR Manager at tech
                        companies", "Real Estate Agent". Be descriptive but not too narrow.
                      </Step>
                      <Step number={3} title="Set Location">
                        Start typing a city or region in the <strong>Location</strong> field.
                        After you type 3 or more characters, a dropdown will appear with matching
                        locations—select one from the list to make sure the spelling is exactly
                        right. This matters: LinkedIn search is location-sensitive.
                      </Step>
                      <Step number={4} title="Set Results Limit">
                        Choose how many contacts to return. Each contact costs {PEOPLE_SEARCH_CREDIT_TEXT},
                        so start with a small test search before committing to a larger one.
                      </Step>
                      <Step number={5} title="Use Advanced Filters (optional)">
                        Click <strong>Advanced filters</strong> to access 15+ extra fields:
                        Job Title, Department, Management Level, Skills, Years of Experience,
                        Company Name, Industry, Company Size, Education, and more. Only fill in
                        what matters—leaving filters blank is fine.
                      </Step>
                      <Step number={6} title="Pick a List and Search">
                        Choose an existing list from the dropdown, or type a name and click
                        <strong> Create new list</strong>. Then click <strong>→ Continue</strong>.
                        When the search completes, open the list to review the results.
                      </Step>
                    </div>
                  </div>

                  <Tip>
                    <strong>Pro tip — Start broad, then narrow:</strong> If you over-filter,
                    LinkedIn returns fewer results or even zero. Start with just a Description
                    and Location. Once you see the results, you'll know what additional filters
                    would help refine them.
                  </Tip>

                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Common Questions:</p>
                    <div className="space-y-3">
                      <div className="rounded-lg bg-muted/50 p-3">
                        <p className="text-xs font-semibold mb-1">Why did I get zero results?</p>
                        <p className="text-xs text-muted-foreground">
                          Usually this means your filters are too specific. Try removing some
                          advanced filters, or check that your location was selected from the
                          dropdown (not typed manually).
                        </p>
                      </div>
                      <div className="rounded-lg bg-muted/50 p-3">
                        <p className="text-xs font-semibold mb-1">Not all results have emails. Is that normal?</p>
                        <p className="text-xs text-muted-foreground">
                          Yes—email availability depends on what's publicly linked to a LinkedIn
                          profile. Use the <strong>Data Enrichment</strong> feature to find
                          missing emails after your search.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="local" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary" />
                    Local Search
                  </CardTitle>
                  <CardDescription>
                    The simplest way to find local businesses in any city
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Local Search finds brick-and-mortar businesses and local service providers
                    using Google Maps data. It's the easiest search to start with—just two
                    fields—and it costs {LOCAL_SEARCH_CREDIT_TEXT} (and
                    free if no email is found).
                  </p>

                  <div className="space-y-4">
                    <Step number={1} title="Select Local Search">
                      Click the <strong>Local Search</strong> card on the New Search page.
                    </Step>
                    <Step number={2} title="Enter Business Type">
                      Type what kind of business you want to find. Examples: "Dentist",
                      "Hair Salon", "Auto Repair Shop", "Yoga Studio", "Real Estate Agency".
                      You can also be specific: "Italian Restaurant" or "Family Law Attorney".
                    </Step>
                    <Step number={3} title="Enter Location">
                      Type a city name (e.g., "Miami, FL" or "Seattle, WA"). After 3
                      characters, a dropdown appears with matching locations—pick one to
                      ensure the correct format.
                    </Step>
                    <Step number={4} title="Pick a List and Run">
                      Select or create a list, then click <strong>→ Continue</strong>. When the
                      search completes, open the list to review the results.
                    </Step>
                  </div>

                  <Note>
                    Local Search results can include business and contact details when they are
                    available. Treat the results as a starting point: review each business before
                    you begin outreach.
                  </Note>

                  <Tip>
                    <strong>Local Search is great for testing:</strong> Before spending {PEOPLE_SEARCH_CREDIT_TEXT}
                    on People Search contacts, use Local Search to validate whether a
                    particular type of business in a city actually exists in large enough numbers
                    for your campaign.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="company-domain" className="space-y-4">
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="h-5 w-5 text-primary" />
                      Company Search
                    </CardTitle>
                    <CardDescription>
                      Build a target account list by searching for companies
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Company Search finds businesses—not individual people—based on filters
                      like industry, company size, technologies they use, and revenue range.
                      It's the starting point for account-based marketing: find the companies
                      first, then drill into their contacts with a Domain Search.
                    </p>

                    <div className="space-y-2">
                      <p className="text-sm font-semibold">Available filters:</p>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        {[
                          "Description / Keywords",
                          "Location & Radius",
                          "Industry",
                          "Company Name",
                          "Website / Domain",
                          "Technologies Used",
                          "Employee Count Range",
                          "Annual Revenue Range",
                        ].map((f) => (
                          <div key={f} className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
                            {f}
                          </div>
                        ))}
                      </div>
                    </div>

                    <Tip>
                      Use the <strong>Technologies</strong> filter to find companies running a
                      specific software stack—useful if you sell integrations or services that
                      complement a particular platform.
                    </Tip>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Globe className="h-5 w-5 text-primary" />
                      Domain Search
                    </CardTitle>
                    <CardDescription>
                      Get every contact at a specific company with one search
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Domain Search takes a single company name or website address and returns
                      all publicly available email contacts at that company. If you already
                      know exactly which company you want to target, this is the fastest way
                      to get their team's contact details.
                    </p>

                    <div className="space-y-3">
                      <Step number={1} title="Select Domain Search">
                        Click the <strong>Domain Search</strong> card.
                      </Step>
                      <Step number={2} title="Enter Company Name or Website">
                        Type either the company name (e.g., "Amazon") or their website
                        (e.g., "amazon.com"). Either format works.
                      </Step>
                      <Step number={3} title="Run the Search">
                        Pick a list, click <strong>→ Continue</strong>, and wait. Credits are
                        charged per contact found—so if 7 staff members have public emails,
                        you'll use {DOMAIN_SEVEN_CONTACTS_CREDITS} credits.
                      </Step>
                    </div>

                    <Note>
                      Domain Search only finds contacts with <em>publicly available</em> email
                      addresses. For companies with strict privacy settings, you may get fewer
                      results than expected.
                    </Note>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="influencer" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Instagram className="h-5 w-5 text-primary" />
                    Influencer Search
                  </CardTitle>
                  <CardDescription>
                    Find social media influencers on Instagram, TikTok, and YouTube
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Influencer Search helps you find content creators whose audiences match
                    your target customer. Whether you're looking for micro-influencers (10K
                    followers) for authentic brand partnerships or larger accounts for broad
                    exposure, you can filter precisely for what fits your campaign and budget.
                  </p>

                  <div className="space-y-4">
                    <Step number={1} title="Select Platform">
                      At the top of the Influencer Search form, choose your platform:
                      <strong> Instagram</strong>, <strong>TikTok</strong>, or{" "}
                      <strong>YouTube</strong>. Each has platform-specific filters.
                    </Step>
                    <Step number={2} title="Set Audience Filters">
                      The most important filters are:
                      <ul className="mt-1 space-y-1 list-disc list-inside text-xs">
                        <li><strong>Hashtags</strong> — content categories (e.g., #fitness, #entrepreneur)</li>
                        <li><strong>Followers</strong> — minimum and maximum follower range</li>
                        <li><strong>Engagement Rate</strong> — how active their audience is</li>
                        <li><strong>Language</strong> — the language the influencer posts in</li>
                        <li><strong>Category</strong> — niche (Beauty, Tech, Lifestyle, etc.)</li>
                      </ul>
                    </Step>
                    <Step number={3} title="Optional: Search by Username">
                      If you already know a specific influencer, click{" "}
                      <strong>Search by Username</strong> to look up their profile directly.
                    </Step>
                    <Step number={4} title="Location and verified accounts">
                      Creators rarely list where they live, so the location is searched as a
                      keyword next to your niche. Pick the country or city itself from the
                      suggestions, or leave it empty for a wider search. Ticking{" "}
                      <strong>Verified accounts only</strong> or using a narrow follower range
                      shrinks results a lot.
                    </Step>
                    <Step number={5} title="Add Email Enrichment (optional)">
                      Run the search first, then use <strong>Data Enrichment</strong> from the
                      saved list if you want to look for missing email addresses. This costs{" "}
                      {ENRICH_EMAIL_CREDIT_TEXT} when contact information is found. Creator emails
                      come from what they publish in their bio; lookups work from LinkedIn
                      profiles, so they rarely find more for creator-only leads.
                    </Step>
                  </div>

                  <Tip>
                    <strong>Micro-influencers (10K–100K followers)</strong> typically have
                    higher engagement rates and more niche audiences—often a better ROI than
                    mega-influencers for targeted products or services.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* ── SAVED LISTS ─────────────────────────────────────────────────── */}
        <TabsContent value="saved-lists" className="space-y-4">
          <Tabs
            value={activeSubTab["saved-lists"]}
            onValueChange={(v) => subTab("saved-lists", v)}
          >
            <TabsList className="mb-6 h-auto w-full justify-start group-data-[orientation=horizontal]/tabs:h-auto gap-1 overflow-x-auto rounded-none bg-transparent p-0 shadow-[inset_0_-1px_0_var(--border)]">
              {[
                { value: "viewing-results", label: "Viewing Results" },
                { value: "managing-leads", label: "Managing Leads" },
                { value: "history", label: "Search History" },
              ].map((t) => (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground shadow-none hover:border-muted-foreground/30 hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-primary dark:data-[state=active]:bg-transparent"
                >
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="viewing-results" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <List className="h-5 w-5 text-primary" />
                    Viewing Your Lead Lists
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    All your search results are saved in <strong>Lead Search → Saved Lists</strong>.
                    You'll see a grid of list cards — each one represents a set of leads from one
                    or more searches.
                  </p>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">On the Saved Lists page:</p>
                    {[
                      { label: "Filter tabs", desc: "Switch between All, People, Domain, Local, Company, and Influencer lists. The number in brackets shows how many lists of each type you have." },
                      { label: "Search", desc: "Find a specific list by typing its name." },
                      { label: "Active / Archive toggle", desc: "Lists you're actively working with appear in Active. Once you're done with a campaign, you can archive lists to keep things tidy." },
                      { label: "Grid / List view", desc: "Switch between a visual card grid and a compact list view." },
                      { label: "Each list card", desc: "Shows the list type, how many leads are in it, how many have verified emails, and when it was created." },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg bg-muted/50 p-3">
                        <p className="text-xs font-semibold mb-0.5">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.desc}</p>
                      </div>
                    ))}
                  </div>

                  <p className="text-sm font-semibold mt-4">Inside a List (the Results Table):</p>
                  <p className="text-sm text-muted-foreground">
                    Click any list card to open it. You'll see all your leads in a table with
                    these columns:
                  </p>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    {[
                      ["Name", "Photo, full name, job title, location, followers and profile links. Click the name to open the lead's details: bio, every profile link, contact info, labels and AI tools"],
                      ["AI Assistant", "One AI menu to generate messages, summaries, and more for this specific person"],
                      ["Lead Score", "A fit score and recommended next step after you run Score Leads"],
                      ["Contact Info", "Email status, phone number, and buttons to add missing contact details"],
                      ["Company", "Company name and LinkedIn link"],
                      ["Labels", "Tags you've applied to track outreach status"],
                      ["Created", "When this lead was added to your list"],
                    ].map(([col, desc]) => (
                      <div key={col} className="flex gap-2">
                        <span className="font-medium shrink-0 w-24">{col}</span>
                        <span>{desc}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* ── The AI menu and email badges ── */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles aria-hidden="true" className="h-5 w-5 text-primary" />
                    The AI Menu and Email Badges
                  </CardTitle>
                  <CardDescription>
                    A calmer results table: one AI button per lead and badges in plain words
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Each lead has one <strong>AI</strong> button. Open it (click, or Tab to it and
                    press Enter) and pick Similar People, Direct Message, Summary, Subject Lines,
                    Email Intro, Custom Prompt or Prompt Library. The arrow keys move through the
                    menu. The result opens in the side panel, and closing the panel takes you back
                    to that lead.
                  </p>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <p className="text-sm font-semibold text-foreground">Email badges (hover for the meaning):</p>
                    {[
                      ["Email found", "Found — not yet verified"],
                      ["Possible email", "Potential — guessed from the company website"],
                      ["No email", "Not found. Use Add Email to look it up."],
                    ].map(([badge, desc]) => (
                      <div key={badge} className="flex gap-2">
                        <span className="w-28 shrink-0 font-medium text-foreground">{badge}</span>
                        <span>{desc}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="managing-leads" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>The Action Bar</CardTitle>
                  <CardDescription>
                    Everything you can do with your leads, right above the table
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">
                    At the top of every list, you'll find an action bar with tools for working
                    with your leads. Here's what each button does:
                  </p>

                  <div className="space-y-3">
                    {[
                      {
                        icon: Clock,
                        label: "History",
                        desc: "See every search that added leads to this list, with its type, criteria, result count and status. Completed searches have Run again and Weekly buttons.",
                      },
                      {
                        icon: Filter,
                        label: "Email filter tabs",
                        desc: "Filter leads by email status: All, Email found, Email not found, or Potential (an address guessed from the company website). Useful for focusing on leads you can contact today.",
                      },
                      {
                        icon: Sparkles,
                        label: "Data Enrichment",
                        desc: "Look for email addresses for eligible leads in this list. The completion notice tells you how many emails were found.",
                      },
                      {
                        icon: WandSparkles,
                        label: "Score Leads",
                        desc: "Rank leads by how well they match the business information in your Knowledge Base. Scores, an outreach angle, and a suggested next action appear in the table.",
                      },
                      {
                        icon: BrainCircuit,
                        label: "AI Agent",
                        desc: "Jump to the AI Agent page to set up a search that runs on its own schedule (see the AI Tools section for more).",
                      },
                      {
                        icon: Download,
                        label: "Export CSV",
                        desc: "Download all leads in the current list as a CSV file. Free — no credits charged. Opens in Excel, Google Sheets, or your CRM.",
                      },
                    ].map((item) => (
                      <div key={item.label} className="flex gap-3 p-3 rounded-lg border">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <item.icon className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{item.label}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Working With Selected Leads</CardTitle>
                  <CardDescription>
                    Tick leads to act on many at once
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">
                    Tick the box next to any lead (or the box in the table header to select the
                    whole page). A bar appears above the table showing how many leads are
                    selected, with these actions:
                  </p>
                  <div className="space-y-3">
                    {[
                      { icon: Mail, label: "Email / Phone", desc: "Look up missing email addresses or phone numbers for the selected leads. You're only charged when something is found." },
                      { icon: WandSparkles, label: "Score", desc: "Score just the selected leads against your Knowledge Base." },
                      { icon: Tags, label: "Choose label → Apply", desc: "Pick one of your custom labels and apply it to every selected lead." },
                      { icon: Copy, label: "Destination list → Copy or Move", desc: "Pick another of your lists, then Copy (the leads stay here too) or Move (they leave this list)." },
                      { icon: X, label: "Remove", desc: "Take the selected leads out of this list." },
                      { icon: Download, label: "ScaleMail CSV", desc: "Download the selected leads as a CSV laid out for ScaleMail import." },
                      { icon: Webhook, label: "Webhook → Send", desc: "Shown once you connect a webhook under Resources → Integrations. Pick it and click Send to post the selected leads to that address." },
                      { icon: Send, label: "PipeLeads / MailBaser", desc: "Shown when your account is connected. Sends the selected leads to your CRM or MailBaser (see Labels, Export & Send)." },
                    ].map((item) => (
                      <div key={item.label} className="flex gap-3 p-3 rounded-lg border">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <item.icon className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{item.label}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Tip>
                    Large bulk jobs run in the background. A progress banner shows while they
                    work, and <strong>Clear</strong> at the right of the bar unselects everything.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    Search History
                  </CardTitle>
                  <CardDescription>
                    See every search that's been run into a list
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Every list keeps a full log of the searches that added leads to it. This
                    helps you remember what you've already searched for and avoid duplicating
                    work.
                  </p>

                  <div className="space-y-3">
                    <Step number={1} title="Open Search History">
                      Inside any list, click the <strong>History</strong> button in the action
                      bar. A panel slides in from the right side of the screen.
                    </Step>
                    <Step number={2} title="Read the History Entries">
                      Each entry shows:
                      <ul className="mt-1 space-y-1 list-disc list-inside text-xs">
                        <li>The search type (People, Local, Company, etc.)</li>
                        <li>When the search was run</li>
                        <li>The search parameters used (description, location, etc.)</li>
                        <li>How many results were returned</li>
                        <li>The status: Completed ✓, Running ⟳, or Failed ✗</li>
                      </ul>
                    </Step>
                    <Step number={3} title="Run it again, or every week">
                      Completed searches have two buttons. <strong>Run again</strong> repeats the
                      same search into this list in the background (it's charged like a new
                      search). <strong>Weekly</strong> turns the search into an AI Agent that runs
                      once a week; you can change or pause it under AI Tools → AI Agent.
                    </Step>
                  </div>

                  <Note>
                    If a search shows "Running," it's still in progress. Wait a minute and
                    refresh the page — the results will appear in your list automatically.
                  </Note>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* ── DATA ENRICHMENT ──────────────────────────────────────────────── */}
        <TabsContent value="enrichment" className="space-y-4">
          <Tabs
            value={activeSubTab["enrichment"]}
            onValueChange={(v) => subTab("enrichment", v)}
          >
            <TabsList className="mb-6 h-auto w-full justify-start group-data-[orientation=horizontal]/tabs:h-auto gap-1 overflow-x-auto rounded-none bg-transparent p-0 shadow-[inset_0_-1px_0_var(--border)]">
              {[
                { value: "what-is-enrichment", label: "What Is Enrichment?" },
                { value: "email-enrichment", label: "Email Enrichment" },
                { value: "phone-enrichment", label: "Phone Enrichment" },
              ].map((t) => (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground shadow-none hover:border-muted-foreground/30 hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-primary dark:data-[state=active]:bg-transparent"
                >
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="what-is-enrichment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    What Is Data Enrichment?
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    When you first search for leads, PipeLeads pulls whatever contact information
                    is publicly available. Sometimes that means you'll get a name and LinkedIn
                    profile, but no email address. Data Enrichment fills those gaps.
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Enrichment uses the lead's LinkedIn profile to find a verified email address
                    or phone number through specialist tools. It's like hiring a researcher to
                    track down contact details for each person on your list.
                  </p>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="rounded-lg border p-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-primary" />
                        <p className="text-sm font-semibold">Email Enrichment</p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Finds a professional email address for leads who don't have one in
                        your list. Works best for LinkedIn-sourced leads.
                      </p>
                    </div>
                    <div className="rounded-lg border p-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-primary" />
                        <p className="text-sm font-semibold">Phone Enrichment</p>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Finds a mobile phone number for a lead. Useful for direct outreach
                        via text message or phone calls.
                      </p>
                    </div>
                  </div>

                  <Tip>
                    <strong>Good news on pricing:</strong> Enrichment only charges credits
                    when contact info is actually found. If a lookup comes back empty, you
                    don't pay anything — so there's no risk in trying.
                  </Tip>

                  <Note>
                    Enrichment results include a status badge: <strong>Email found</strong> (found,
                    not yet verified), <strong>Possible email</strong> (guessed from the company
                    website), or <strong>No email</strong> (not found). Always respect email
                    deliverability best practices when using Potential emails.
                  </Note>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="email-enrichment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5 text-primary" />
                    Finding Email Addresses
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    You can find email addresses one at a time or in bulk for your entire list.
                    Here's how to do both:
                  </p>

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-semibold mb-3">Option 1 — Enrich one lead at a time</p>
                      <div className="space-y-3">
                        <Step number={1} title="Find the lead in your list">
                          Open your list and locate the lead whose email you want to find.
                        </Step>
                        <Step number={2} title='Click "Add Email"'>
                          In the <strong>Contact Info</strong> column, you'll see a small
                          button labelled <strong>Add Email</strong>. Click it.
                        </Step>
                        <Step number={3} title="Wait for the result">
                          A loading indicator appears while the system searches. When it finishes,
                          an email address and status badge appear in the column if one was found.
                        </Step>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <p className="text-sm font-semibold mb-3">Option 2 — Bulk enrich your entire list</p>
                      <div className="space-y-3">
                        <Step number={1} title='Click "Data Enrichment" in the action bar'>
                          Above your results table, click the <strong>Data Enrichment</strong>{" "}
                          button (the one with the sparkle icon).
                        </Step>
                        <Step number={2} title="Review the completion notice">
                          PipeLeads checks eligible leads that do not already have an email. A
                          completion notice tells you how many were checked and how many emails
                          were found.
                        </Step>
                        <Step number={3} title="Review your list">
                          The list refreshes after enrichment. Use the Email found filter to
                          focus on leads ready for email outreach.
                        </Step>
                      </div>
                    </div>
                  </div>

                  <Tip>
                    <strong>Best time to enrich:</strong> After running a People Search,
                    use bulk enrichment immediately before reviewing your list. That way,
                    by the time you're ready to start outreach, most contacts will already
                    have verified email addresses.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="phone-enrichment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Phone className="h-5 w-5 text-primary" />
                    Finding Phone Numbers
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Phone enrichment works the same way as email enrichment, but finds a mobile
                    number instead. This is useful if your outreach strategy includes text
                    messages, WhatsApp, or phone calls.
                  </p>

                  <div className="space-y-4">
                    <Step number={1} title="Find the lead in your list">
                      Open your list and find the lead you want a phone number for.
                    </Step>
                    <Step number={2} title='Click "Get Phone"'>
                      In the <strong>Contact Info</strong> column, click the{" "}
                      <strong>Get Phone</strong> button. A loading indicator appears.
                    </Step>
                    <Step number={3} title="See the result">
                      If a number is found, it appears directly in the column. If not found,
                      you'll see a "Not Found" status. You can also manually type in a phone
                      number using the <strong>Add Phone</strong> option.
                    </Step>
                  </div>

                  <Note>
                    Phone enrichment works best for People Search leads with LinkedIn profiles.
                    Local Search businesses usually already include a phone number from Google
                    Maps, so you may not need to enrich those.
                  </Note>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* ── AI TOOLS ────────────────────────────────────────────────────── */}
        <TabsContent value="ai-tools" className="space-y-4">
          <Tabs
            value={activeSubTab["ai-tools"]}
            onValueChange={(v) => subTab("ai-tools", v)}
          >
            <TabsList className="mb-6 h-auto w-full justify-start group-data-[orientation=horizontal]/tabs:h-auto gap-1 overflow-x-auto rounded-none bg-transparent p-0 shadow-[inset_0_-1px_0_var(--border)]">
              {[
                { value: "knowledge-base", label: "Knowledge Base" },
                { value: "ai-assistant", label: "AI Assistant" },
                { value: "ai-agents", label: "AI Agents" },
              ].map((t) => (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground shadow-none hover:border-muted-foreground/30 hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-primary dark:data-[state=active]:bg-transparent"
                >
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="knowledge-base" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary" />
                    Knowledge Base (Your Business Profile)
                  </CardTitle>
                  <CardDescription>
                    Set this up first — it's what makes every AI action personalized to your business
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    The Knowledge Base is where you tell PipeLeads about your business. Think of
                    it as briefing a new team member — the more you explain about who you are,
                    what you sell, and who your ideal customer is, the better the AI-generated
                    messages will sound. This is the single most important step to get great
                    results from AI Actions.
                  </p>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">Core Business Profile fields:</p>
                    {[
                      { label: "Business Name", desc: "Your company or brand name" },
                      { label: "Business Website", desc: "Your website URL (helps the AI learn more about you)" },
                      { label: "What do you sell?", desc: "Describe your product or service in plain language" },
                      { label: "Who does it help?", desc: "Describe your ideal customer — their role, industry, problem" },
                      { label: "What does it do for them?", desc: "The main benefit or outcome your offer delivers" },
                      { label: "Contact person name", desc: "The name that will appear in outreach messages (usually you)" },
                      { label: "Personality", desc: "The tone of voice for generated content (e.g., 'Professional but friendly')" },
                    ].map((item) => (
                      <div key={item.label} className="flex gap-2 text-sm">
                        <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                        <span>
                          <strong>{item.label}</strong>{" "}
                          <span className="text-muted-foreground">— {item.desc}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">Data Sources (optional but powerful):</p>
                    <p className="text-sm text-muted-foreground">
                      Below the profile fields, you can add more context that the AI will draw
                      on when generating content:
                    </p>
                    {[
                      { label: "Website Crawl", desc: "Let PipeLeads read your website automatically" },
                      { label: "Text", desc: "Paste in any extra context — company history, FAQs, product details" },
                      { label: "Q&A pairs", desc: "Add specific questions and answers you want the AI to know" },
                      { label: "PDF Upload", desc: "Upload brochures, case studies, or other documents" },
                    ].map((item) => (
                      <div key={item.label} className="flex gap-2 text-sm">
                        <Star className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                        <span>
                          <strong>{item.label}</strong>{" "}
                          <span className="text-muted-foreground">— {item.desc}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  <Tip>
                    Fill in all seven core fields before you run your first AI action. Even
                    basic information dramatically improves message quality. You can always
                    come back and update it as your messaging evolves.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="ai-assistant" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5 text-primary" />
                    AI Assistant
                  </CardTitle>
                  <CardDescription>
                    Generate personalized messages and content for each lead
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    The AI Assistant creates personalized outreach content for any lead in your
                    list. It uses the lead's name, job title, company, and location — combined
                    with your business profile — to generate messages that actually sound like
                    they were written for that specific person.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    <strong>AI actions use regular AI credits</strong> based on token usage,
                    using the AI API keys configured in Settings.
                  </p>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">How to use AI Assistant on a lead:</p>
                    <Step number={1} title="Open your list">
                      Navigate to Saved Lists and click on the list containing the lead.
                    </Step>
                    <Step number={2} title="Find the AI Assistant column">
                      In the results table, find the <strong>AI Assistant</strong> column.
                      Each lead has one <strong>AI</strong> menu button.
                    </Step>
                    <Step number={3} title="Open the menu and pick an action">
                      Each menu item creates a different type of content. The result appears in
                      a panel alongside the lead's information.
                    </Step>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Available AI Actions:</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left pb-2 font-semibold">Action</th>
                            <th className="text-left pb-2 font-semibold pl-4">What It Creates</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {[
                            ["Direct Message", "A short, personalized outreach message (perfect for LinkedIn DMs)"],
                            ["Summary", "A research brief on this prospect — great for sales call prep"],
                            ["Subject Line", "3–5 email subject line options, personalized to this person"],
                            ["Intro", "An opening paragraph for an email, in your voice"],
                            ["Custom", "Run any prompt you write — fully flexible"],
                            ["Library", "Use a saved prompt template from your library"],
                            ["Similar People", "Suggest search parameters to find more people like this lead"],
                          ].map(([action, desc]) => (
                            <tr key={action}>
                              <td className="py-2 font-medium pr-4 whitespace-nowrap">{action}</td>
                              <td className="py-2 text-muted-foreground pl-4">{desc}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <Tip>
                    <strong>The Custom action is the most powerful.</strong> Try prompts like:
                    "Write a cold email referencing that they work in [their industry] and mention
                    our [specific benefit]" or "Generate 3 LinkedIn connection request messages
                    for this person, each with a different angle."
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="ai-agents" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BrainCircuit className="h-5 w-5 text-primary" />
                    AI Agents
                  </CardTitle>
                  <CardDescription>
                    Set up reusable prospecting workflows that can run on a schedule
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    An AI Agent is a reusable prospecting workflow. You choose who to search
                    for, which follow-up actions to run, and optional webhook URLs for sending
                    the results to another tool. You can run the workflow from the agent page.
                  </p>

                  <div className="space-y-4">
                    <p className="text-sm font-semibold">Setting up your first agent:</p>
                    <Step number={1} title='Go to AI Tools → AI Agent'>
                      Click <strong>AI Agent</strong> in the sidebar under AI Tools. You'll
                      see your existing agents (or an empty state if this is your first).
                    </Step>
                    <Step number={2} title='Click "New AI Agent"'>
                      Give it a descriptive name, like "Weekly Dentist Prospector" or
                      "Monthly LinkedIn Outreach — SaaS Founders."
                    </Step>
                    <Step number={3} title="Configure the Search">
                      Choose a search type, then enter a description and location. Keep the
                      description simple and specific, such as "Web Designers" or "Dentists."
                    </Step>
                    <Step number={4} title="Add Actions">
                      Choose what happens after the leads are found:
                      <ul className="mt-1 space-y-1 list-disc list-inside text-xs">
                        <li><strong>Enrich emails</strong> — automatically find email addresses</li>
                        <li><strong>Enrich phone</strong> — look for phone numbers</li>
                        <li><strong>AI Summary</strong> — save a prospect summary for each lead</li>
                        <li><strong>AI Direct Message</strong> — save a personalized direct message for each lead</li>
                      </ul>
                    </Step>
                    <Step number={5} title="Save and run">
                      Click <strong>Save</strong>, then <strong>Run</strong> when you are ready.
                      You can also choose a Manual, Daily, Weekly, or Monthly schedule. Scheduled
                      runs require the application scheduler to be configured by your administrator.
                    </Step>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 pt-2">
                    {[
                      { icon: FileText, label: "Draft", desc: "Agent is being built, not running yet" },
                      { icon: Zap, label: "Active", desc: "Available for runs; scheduled runs also need an administrator-configured scheduler" },
                      { icon: Target, label: "Paused", desc: "Temporarily stopped, can be resumed" },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg border p-3 text-center space-y-1">
                        <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <item.icon className="h-3.5 w-3.5" />
                        </div>
                        <p className="text-xs font-semibold">{item.label}</p>
                        <p className="text-xs text-muted-foreground">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* ── LABELS & EXPORT ──────────────────────────────────────────────── */}
        <TabsContent value="labels-export" className="space-y-4">
          <Tabs
            value={activeSubTab["labels-export"]}
            onValueChange={(v) => subTab("labels-export", v)}
          >
            <TabsList className="mb-6 h-auto w-full justify-start group-data-[orientation=horizontal]/tabs:h-auto gap-1 overflow-x-auto rounded-none bg-transparent p-0 shadow-[inset_0_-1px_0_var(--border)]">
              {[
                { value: "labels", label: "Custom Labels" },
                { value: "export", label: "Exporting CSV" },
                { value: "send-to", label: "PipeLeads & MailBaser" },
              ].map((t) => (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground shadow-none hover:border-muted-foreground/30 hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-primary dark:data-[state=active]:bg-transparent"
                >
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="labels" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tags className="h-5 w-5 text-primary" />
                    Custom Labels
                  </CardTitle>
                  <CardDescription>
                    Track your outreach progress with colour-coded tags on every lead
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Labels are tags you attach to individual leads to track where they are in your
                    outreach process. Think of them like sticky notes — you can mark a lead as
                    "Called," "Emailed," "Messaged," or create your own custom tags for your workflow.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-semibold mb-3">Creating a new label:</p>
                      <div className="space-y-3">
                        <Step number={1} title="Go to Lead Search → Custom Labels">
                          Click <strong>Custom Labels</strong> in the sidebar.
                        </Step>
                        <Step number={2} title="Type a label name">
                          In the text field, type your new label name — for example,
                          "Follow Up," "Not Interested," "Hot Lead," or "Proposal Sent."
                        </Step>
                        <Step number={3} title='Click "+ Add"'>
                          Your new label is saved and immediately available to use on any lead.
                        </Step>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <p className="text-sm font-semibold mb-3">Applying a label to a lead:</p>
                      <div className="space-y-3">
                        <Step number={1} title="Open any list">
                          Go to Saved Lists and open the list containing the lead.
                        </Step>
                        <Step number={2} title='Click "Add" in the Labels column'>
                          In the <strong>Custom Labels</strong> column for that lead, click
                          the <strong>Add</strong> button. A small menu appears showing all
                          your available labels.
                        </Step>
                        <Step number={3} title="Select a label">
                          Click the label you want to apply. It instantly appears as a tag
                          on that lead. You can apply multiple labels to the same lead. To
                          make a new one on the spot, type its name at the bottom of the menu
                          and click <strong>Create</strong>.
                        </Step>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground">
                    To <strong>remove</strong> a label, click the lead's name to open its
                    details and click the <strong>×</strong> on the label. Labels are per-entry — the same lead can have
                    different labels in different lists.
                  </p>

                  <p className="text-sm text-muted-foreground">
                    <strong>Default labels</strong> already available: Called, Messaged, Emailed,
                    Exported to CSV. These cover the most common outreach tracking needs — you
                    may not need to create any additional ones to get started.
                  </p>

                  <Tip>
                    Use labels combined with the filter tabs (above the results table) to
                    focus on specific lead groups. For example: filter to "Email found" then
                    label those leads as you work through them one by one.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="export" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="h-5 w-5 text-primary" />
                    Exporting Your Leads to CSV
                  </CardTitle>
                  <CardDescription>
                    Take your leads into any email tool, CRM, or spreadsheet — always free
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    When you're ready to move leads into your email marketing tool, CRM, or
                    even just a spreadsheet to share with your team, you can export any list
                    as a CSV file with one click. This is completely free — no credits are
                    ever charged for exports.
                  </p>

                  <div className="space-y-3">
                    <Step number={1} title="Open the list you want to export">
                      Go to <strong>Lead Search → Saved Lists</strong> and click on the list.
                    </Step>
                    <Step number={2} title='Click "Export CSV" in the action bar'>
                      You'll find the <strong>Export CSV</strong> button in the action bar
                      above your results table (it has a download icon). Click it.
                    </Step>
                    <Step number={3} title="The file downloads automatically">
                      Your browser will download a CSV file named after your list (e.g.,
                      <em>Dentists-Boca-Raton.csv</em>). The file is saved to your
                      Downloads folder.
                    </Step>
                    <Step number={4} title="Open in your tool of choice">
                      Open the file in Excel, Google Sheets, or import it directly into your
                      CRM (Mailchimp, ActiveCampaign, HubSpot, etc.). The CSV includes 22
                      columns: Full Name, First Name, Last Name, Title, Email, Email Status,
                      Phone, Phone Status, Company, Company Website, Company LinkedIn,
                      Industry, Location, City, State, Country, LinkedIn, Facebook,
                      Instagram, Twitter, Labels, and Created At.
                    </Step>
                  </div>

                  <Note>
                    Export CSV downloads the full list, not only the leads shown by the current
                    email filter. Use a spreadsheet or your CRM after export if you need to work
                    with only a subset.
                  </Note>

                  <Tip>
                    <strong>Before exporting:</strong> Run Data Enrichment first so that as
                    many leads as possible have email addresses. An export with 80% email
                    coverage is much more useful than one with 30%.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="send-to" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Send className="h-5 w-5 text-primary" />
                    Add Leads to PipeLeads or MailBaser
                  </CardTitle>
                  <CardDescription>
                    Send leads straight into your CRM or your email contacts, without a CSV
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    When your account is connected, every list shows a <strong>Send to</strong>{" "}
                    column with two buttons, and the bar that appears when you select leads has
                    the same two buttons. They sign you in as you on the other side, so leads land
                    in your own PipeLeads CRM and your own MailBaser account.
                  </p>

                  <div className="space-y-3">
                    <Step number={1} title="PipeLeads: one click">
                      Click <strong>PipeLeads</strong> to add the lead as a contact, with its
                      company. Leads that are already there are updated, not duplicated.
                    </Step>
                    <Step number={2} title="PipeLeads: more choices">
                      Click the small arrow next to it to also create a deal (pick the pipeline
                      and stage) and to add tags. Your choices are remembered, so the next
                      one-click send uses them.
                    </Step>
                    <Step number={3} title="MailBaser: pick lists and tags once">
                      The first time you click <strong>MailBaser</strong>, choose the lists and
                      tags the contacts should get. After that one click sends with the same
                      choices; use the arrow to change them.
                    </Step>
                    <Step number={4} title="Check the result">
                      A message tells you how many leads were added, how many were new or
                      updated, and how many were skipped. Click <strong>Open</strong> to see
                      them in PipeLeads or MailBaser.
                    </Step>
                  </div>

                  <Note>
                    MailBaser needs an email address, so leads without one are skipped. They are
                    added as prospects, not as subscribers who agreed to receive email. You need a
                    MailBaser account first; if you do not have one, the message says so.
                  </Note>

                  <Tip>
                    Select up to hundreds of leads at once: they are sent 50 at a time. Only the
                    workspace owner can send leads; inside a shared team workspace the buttons
                    are hidden.
                  </Tip>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </TabsContent>
        {/* ── WHAT'S NEW ───────────────────────────────────────────────────── */}
        <TabsContent value="whats-new" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-primary" />
                What's New in Lead Finder
              </CardTitle>
              <CardDescription>The latest changes you'll notice, newest first</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {WHATS_NEW.map((entry) => (
                <div key={entry.date + entry.title} className="flex gap-4">
                  <div className="w-24 shrink-0 pt-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                    {entry.date}
                  </div>
                  <div className="min-w-0 space-y-1 border-l pl-4">
                    <p className="text-sm font-semibold">{entry.title}</p>
                    <p className="text-sm leading-relaxed text-muted-foreground">{entry.body}</p>
                    {entry.tab && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab(entry.tab!)
                          if (entry.sub) subTab(entry.tab!, entry.sub)
                        }}
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        Read how it works →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── INTEGRATIONS, SETTINGS & FAQ ─────────────────────────────────── */}
        <TabsContent value="account-help" className="space-y-4">
          <Tabs
            value={activeSubTab["account-help"]}
            onValueChange={(v) => subTab("account-help", v)}
          >
            <TabsList className="mb-6 h-auto w-full justify-start group-data-[orientation=horizontal]/tabs:h-auto gap-1 overflow-x-auto rounded-none bg-transparent p-0 shadow-[inset_0_-1px_0_var(--border)]">
              {[
                { value: "account", label: "Account & Theme" },
                { value: "integrations", label: "Webhooks" },
                { value: "superpowers", label: "Superpowers & Automations" },
                { value: "faq", label: "FAQ" },
              ].map((t) => (
                <TabsTrigger
                  key={t.value}
                  value={t.value}
                  className="h-auto flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground shadow-none hover:border-muted-foreground/30 hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-primary dark:data-[state=active]:bg-transparent"
                >
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="account" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Moon className="h-5 w-5 text-primary" />
                    Signing In, Your Account and Theme
                  </CardTitle>
                  <CardDescription>How you get in, and how to make Lead Finder look the way you like</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-3">
                    <Step number={1} title="Signing in">
                      Lead Finder uses your Scale Plus account. Open it from the ScalePlus Apps
                      launcher (or the Client Services Suite section in another PipeLeads app) and
                      you're signed in automatically. If you see <strong>Access Denied</strong>,
                      your account doesn't include Lead Finder yet: click <strong>Sign out</strong>{" "}
                      and contact support or your account administrator.
                    </Step>
                    <Step number={2} title="Your account menu">
                      Click your name at the bottom-left of the sidebar. You'll see your credit
                      usage, <strong>What things cost</strong>, <strong>Open Credit Wallet</strong>,
                      Integrations, Theme, Help &amp; Tutorials, Support and{" "}
                      <strong>Log out</strong>. The avatar at the top-right of the header has a
                      shorter menu with Tutorials, Integrations, Support and Log out.
                    </Step>
                    <Step number={3} title="Light or dark">
                      Click the moon (or sun) button in the header to switch, or choose{" "}
                      <strong>Theme → Light, Dark or System</strong> in your account menu.
                      System follows your device. Your choice is remembered in this browser.
                    </Step>
                    <Step number={4} title="Folding the sidebar">
                      Collapse the sidebar to icons to get more room for your lead tables. With it
                      collapsed, point at your avatar to see your credit balance. On a phone the
                      sidebar opens as a drawer and your balance shows as a chip in the header.
                    </Step>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="integrations" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Webhook className="h-5 w-5 text-primary" />
                    Webhook Integrations
                  </CardTitle>
                  <CardDescription>Send selected leads to any tool that accepts a webhook</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    A webhook is a web address another tool gives you (Zapier, Make, your own
                    server, and so on). Once you connect one, you can post selected leads to it
                    straight from any list.
                  </p>
                  <div className="space-y-3">
                    <Step number={1} title="Open Resources → Integrations">
                      Or choose <strong>Integrations</strong> from your account menu.
                    </Step>
                    <Step number={2} title="Fill in Connect webhook">
                      <strong>Name</strong> is what you'll see in the bulk actions bar.{" "}
                      <strong>HTTPS URL</strong> is where the leads are posted (it must start with
                      https://). <strong>Signing secret</strong> is at least 16 characters; every
                      request is signed with it so the receiving tool can check it came from you.
                    </Step>
                    <Step number={3} title="Send leads">
                      Open a saved list, tick the leads you want, choose your webhook in the bulk
                      actions bar and click <strong>Send</strong>. Delivery is queued and runs in
                      the background.
                    </Step>
                    <Step number={4} title="Remove a webhook">
                      Under <strong>Connected webhooks</strong>, click the trash icon next to it.
                    </Step>
                  </div>
                  <Note>
                    AI Agents have their own <strong>Connections</strong> step where you can add
                    webhook addresses that receive each run's results. See AI Tools → AI Agents.
                  </Note>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="superpowers" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-primary" />
                    Use Lead Finder From Claude, Codex or Cursor
                  </CardTitle>
                  <CardDescription>ScalePlus Superpowers lets your AI assistant work in Lead Finder, with your approval</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-3">
                    <Step number={1} title="Open the setup guide">
                      Open the <strong>Agent</strong> panel from the header, expand{" "}
                      <strong>Context</strong> and click <strong>Connect to Superpowers</strong>. It
                      walks you through installing Superpowers and connecting your ClickCampaigns
                      account. No API key is needed.
                    </Step>
                    <Step number={2} title="Ask in your own words">
                      From Claude Code, Codex or Cursor you can find and read your lists, turn a
                      description into a search, check credits and prices, see recent searches and
                      labels, and get a CSV download link (it opens in your signed-in browser).
                    </Step>
                    <Step number={3} title="Approve before anything runs">
                      Searches, re-runs, enrichment, scoring, label changes, sending leads to
                      PipeLeads CRM or MailBaser, and scheduled AI Agents arrive as a preview with
                      an approval link. Nothing runs or spends credits until you approve it.
                    </Step>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Saved-Lead Automations</CardTitle>
                  <CardDescription>Start Scale Plus workflows from your saved leads</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Where your Scale Plus automation connection is turned on, a workflow can start
                    when an existing prospect is added to one of your active lists or gets a
                    label. Conditions can check whether a contact is in a list or has a label, and
                    the available action applies one of your existing labels to that contact's
                    list entry.
                  </p>
                  <Note>
                    The contact's email must match a lead you own in the chosen list. If several
                    entries match you pick the right one; nothing is guessed. These automations
                    never create leads, run searches, enrich, use AI, send messages or spend
                    credits, and saved prospects are not subscribed to email.
                  </Note>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="faq" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <HelpCircle className="h-5 w-5 text-primary" />
                    Frequently Asked Questions
                  </CardTitle>
                  <CardDescription>Quick answers to what people ask most</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="divide-y">
                    {FAQ.map((item) => (
                      <li key={item.q} className="py-3 first:pt-0 last:pb-0">
                        <p className="text-sm font-semibold">{item.q}</p>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              <Tip>
                Still stuck? Open <Link href="/resources/support" className="font-medium text-primary hover:underline">Resources → Support</Link>{" "}
                to reach the support team.
              </Tip>
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </div>
  )
}
