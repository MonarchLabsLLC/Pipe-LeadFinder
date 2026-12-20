"use client"

/* eslint-disable react/no-unescaped-entities */

import { useFeatureCopy as useControlLocale } from "@/lib/localization/account-provider";
import { useFeatureCopy, useFormattingLocale } from "@/lib/localization/account-provider";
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

// ─── Guide search index ───────────────────────────────────────────────────────
// Every topic the guide covers, with the tab (and sub-tab) that holds it, so the
// search box can jump straight to the right place.

type GuideTopic = { title: string; keywords: string; tab: string; sub?: string }

const GUIDE_TOPICS: GuideTopic[] = [
  { title: "What's New", keywords: "new release updates changes latest", tab: "whats-new" },
  { title: "Welcome to PipeLeads", keywords: "overview introduction start what is", tab: "getting-started", sub: "overview" },
  { title: "Getting around: sidebar, header and account menu", keywords: "dashboard navigation sidebar menu header client services suite apps crm projectbaser calendarbug invoicer docsigner breadcrumb search palette", tab: "getting-started", sub: "dashboard" },
  { title: "Credits, prices and the Credit Wallet", keywords: "credits balance buy top up wallet cost price billing low amber red", tab: "getting-started", sub: "credits" },
  { title: "The five search types", keywords: "search types cards list people local company domain influencer", tab: "lead-search", sub: "search-types" },
  { title: "Talk to the Pro Max agent", keywords: "agent pro max chat conversation approval card approve reject ask", tab: "lead-search", sub: "agent" },
  { title: "Attach files to the Agent", keywords: "attach file upload paperclip drag paste image picture png jpg webp gif pdf txt markdown csv json html", tab: "lead-search", sub: "agent" },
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
  { title: "Lead sources (Apify and Firecrawl)", keywords: "lead sources apify firecrawl apollo header toggle website email findings work email", tab: "account-help", sub: "integrations" },
  { title: "Plugins (Scale Plugin Store)", keywords: "plugins store approval monthly credit cap scaleplus dashboard", tab: "account-help", sub: "integrations" },
  { title: "Superpowers, Claude, Codex and saved-lead automations", keywords: "superpowers claude codex cursor clickcampaigns mcp automations workflow trigger", tab: "account-help", sub: "superpowers" },
  { title: "Languages, theme, account and signing in", keywords: "language english french spanish german italian flag locale theme dark light system log out sign in keycloak access denied account", tab: "account-help", sub: "account" },
  { title: "Frequently asked questions", keywords: "faq questions help support troubleshooting", tab: "account-help", sub: "faq" },
]

// ─── What's New and FAQ content ───────────────────────────────────────────────

type WhatsNewEntry = { date: string; title: string; body: string; tab?: string; sub?: string }

const WHATS_NEW: WhatsNewEntry[] = [
  {
    date: "Dec 10, 2026",
    title: "Outreach Agent in the Client Services Suite",
    body: "The sidebar now lists all seven Client Services Suite apps in one shared order: Lead Finder, Outreach Agent, CalendarBug, PipeLeads CRM, Invoicer, DocSigner and ProjectBaser.",
    tab: "getting-started",
    sub: "dashboard",
  },
  {
    date: "Dec 9, 2026",
    title: "Attach files to the Agent",
    body: "Click the paperclip in the Agent message box, or drag or paste files onto it, to send pictures (PNG, JPG, WEBP, GIF), PDFs or text files (TXT, Markdown, CSV, JSON, HTML) with your message. Up to 5 files, 4 MB in total. The Agent reads them, for example a list of target companies or a customer profile, and anything it prepares from them still waits for your approval.",
    tab: "lead-search",
    sub: "agent",
  },
  {
    date: "Dec 6, 2026",
    title: "Multi-language support",
    body: "Public pages are now available in English, French, Spanish, German and Italian from a flag-only language menu. Signed-in members follow their Scale Plus account language across navigation, search filters, lead results and Lead Finder Agent replies.",
    tab: "account-help",
    sub: "account",
  },
  {
    date: "Dec 2, 2026",
    title: "Lead sources (Apify + Firecrawl) in the header",
    body: "Run Firecrawl alongside Apify from the new Lead sources button in the header (both default on). Firecrawl uses our platform key — no Firecrawl or Apollo key to add — to add website emails, company findings and missing work emails. The Agent and Superpowers can read this setting and its prices.",
    tab: "account-help",
    sub: "integrations",
  },
  {
    date: "Nov 22, 2026",
    title: "Scale Plugins support",
    body: "When enabled for Lead Finder, the Plugins page lists connected Scale Plugin Store apps, pending approval requests (72-hour expiry) and monthly credit caps managed in the ScalePlus dashboard.",
    tab: "account-help",
    sub: "integrations",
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
    a: "Not yet. Email found means we found an address; Possible email means it was guessed from the company website. Treat both as unverified.",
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
  const controlText = useControlLocale("interface-controls");
  const regionalText = useFeatureCopy("resources");
  const guideText = useFeatureCopy("guide-topics")
  const locale = useFormattingLocale()
  const creditText = (source: string, count: number) => guideText(source).replace("{credits}", formatDisplayCredits(count, locale))
  const DOMAIN_SEVEN_CONTACTS_CREDITS = formatDisplayCredits(getScaledDisplayCredits(CREDIT_COSTS["search:domain"]) * 7, locale)
  const PEOPLE_SEARCH_CREDIT_LABEL = creditText("{credits} credits / contact", CREDIT_COSTS["search:people"])
  const PEOPLE_SEARCH_CREDIT_TEXT = creditText("{credits} credits per contact", CREDIT_COSTS["search:people"])
  const LOCAL_SEARCH_CREDIT_LABEL = creditText("{credits} credits / business", CREDIT_COSTS["search:local"])
  const LOCAL_SEARCH_CREDIT_TEXT = creditText("{credits} credits per business", CREDIT_COSTS["search:local"])
  const COMPANY_SEARCH_CREDIT_LABEL = creditText("{credits} credits / company", CREDIT_COSTS["search:company"])
  const DOMAIN_SEARCH_CREDIT_LABEL = creditText("{credits} credits / contact", CREDIT_COSTS["search:domain"])
  const INFLUENCER_SEARCH_CREDIT_LABEL = creditText("{credits} credits / profile", CREDIT_COSTS["search:influencer"])
  const ENRICH_EMAIL_CREDIT_TEXT = creditText("{credits} credits per profile", CREDIT_COSTS["enrich:email"])
  const ENRICH_EMAIL_CREDIT_LABEL = creditText("{credits} credits / lead", CREDIT_COSTS["enrich:email"])
  const ENRICH_PHONE_CREDIT_LABEL = creditText("{credits} credits / lead", CREDIT_COSTS["enrich:phone"])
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

  const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(locale)
  const trimmedQuery = normalize(query.trim())
  const searchResults = trimmedQuery
    ? GUIDE_TOPICS.filter((topic) =>
        trimmedQuery
          .split(/\s+/)
          .every((word) => normalize(`${guideText(topic.title)} ${guideText(topic.keywords)} ${guideText(topic.title)} ${topic.keywords}`).includes(word))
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
        title={regionalText("User Guide & Tutorials")}
        description={regionalText("Everything you need to find, enrich, and connect with your ideal leads in PipeLeads Lead Finder")}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/lead-search/new-search">
                <ArrowLeft aria-hidden="true" className="size-4" />{regionalText("Back to search")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/resources/support">
                <HelpCircle aria-hidden="true" className="size-4" />{regionalText("Support Center")}</Link>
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
          placeholder={regionalText("Search the guide — try “export”, “credits” or “webhook”")}
          aria-label={regionalText("Search the user guide")}
          className="h-11 pr-10 pl-9"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label={regionalText("Clear search")}
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-sm text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
        {trimmedQuery && (
          <div className="mt-2 rounded-xl border bg-card p-1.5" role="region" aria-label={regionalText("Search results")}>
            {searchResults.length === 0 ? (
              <p className="px-3 py-2 text-sm text-muted-foreground">{regionalText("No topics match “")}{query.trim()}{regionalText("”. Try a simpler word, or open the")}{" "}
                <Link href="/resources/support" className="text-primary hover:underline">{regionalText("Support Center")}</Link>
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
                      <span className="font-medium">{guideText(topic.title)}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {guideText(categories.find((c) => c.id === topic.tab)?.label ?? "")}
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
                <span>{guideText(cat.label)}</span>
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
                  {guideText(t.label)}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Radar className="h-5 w-5 text-primary" />{regionalText("Welcome to PipeLeads")}</CardTitle>
                  <CardDescription>{regionalText("Your all-in-one AI platform for finding and connecting with your ideal customers")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("PipeLeads helps you find the right people to reach out to—whether that's local business owners, professionals on LinkedIn, social media influencers, or every contact at a specific company. Instead of spending hours manually researching prospects, you describe who you're looking for and our system finds them for you, complete with contact information.")}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Think of it like having a research assistant who never sleeps. You tell them \"find me dentists in Boca Raton who might need marketing help,\" and a few minutes later you have a list of contacts with names, job titles, email addresses, and LinkedIn profiles—ready for your outreach campaign.")}</p>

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
                          <p className="text-sm font-semibold">{guideText(item.title)}</p>
                          <p className="text-xs text-muted-foreground">{guideText(item.desc)}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Tip>
                    <strong>{regionalText("New here?")}</strong>{" "}{regionalText("The fastest way to get value is to run a Local Search first. It's the simplest search type—just a business type and a city—and you'll have a list of warm leads in under two minutes.")}</Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="dashboard" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{regionalText("Your Dashboard at a Glance")}</CardTitle>
                  <CardDescription>{regionalText("Here's what you'll see every time you log in and where everything lives")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">{regionalText("Lead Finder uses the same frame as the rest of the PipeLeads family, so the sidebar and header work the same in every app. The left sidebar is your main navigation. Here's a quick tour, from top to bottom:")}</p>

                  <div className="space-y-4">
                    {[
                      {
                        icon: LayoutGrid,
                        label: "Client Services Suite",
                        desc: "All seven suite apps in one fixed order: Lead Finder (bold with a dot while you're here), Outreach Agent, CalendarBug, PipeLeads CRM, Invoicer, DocSigner and ProjectBaser. Click another app to open it in the same tab. Click the dark \"Client Services Suite\" band to fold the section away; your choice is remembered.",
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
                        desc: "Shows where you are (for example Lead Search › Saved Lists), the Lead sources button (Apify + Firecrawl), a Search box (press ⌘K or Ctrl+K) that jumps to any page or PipeLeads app, the ScalePlus Apps launcher, the Agent button, the light/dark toggle and your avatar menu (including Language settings).",
                      },
                    ].map((item) => (
                      <div key={item.label} className="flex gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                          <item.icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{guideText(item.label)}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">{guideText(item.desc)}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Note>{regionalText("Your credit balance sits under your name in the")}{" "}<strong>{regionalText("account row")}</strong>{" "}{regionalText("at the bottom-left of the sidebar. Each search and enrichment action uses credits. Click your name and choose")}{" "}<strong>{regionalText("Open Credit Wallet")}</strong>{" "}{regionalText("to buy more.")}</Note>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">{regionalText("Quick-start checklist:")}</p>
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
                  <CardTitle>{regionalText("How Credits Work")}</CardTitle>
                  <CardDescription>{regionalText("Credits are the currency of PipeLeads—here's exactly what they cost")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">{regionalText("Every time PipeLeads finds you a new lead or enriches contact data, it uses a small number of credits. Your current price is shown in the app before you begin, and enrichment is charged only when contact data is found.")}</p>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left pb-2 font-semibold">{regionalText("Action")}</th>
                          <th className="text-right pb-2 font-semibold">{regionalText("Credits Used")}</th>
                          <th className="text-right pb-2 font-semibold text-muted-foreground">{regionalText("Notes")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {[
                          ["People Search (per contact)", PEOPLE_SEARCH_CREDIT_LABEL, "LinkedIn-sourced professional profiles"],
                          ["Local Search (per business)", LOCAL_SEARCH_CREDIT_LABEL, "Free if no email found"],
                          ["Company Search (per company)", COMPANY_SEARCH_CREDIT_LABEL, "Business profile data"],
                          ["Domain Search (per contact)", DOMAIN_SEARCH_CREDIT_LABEL, "All contacts at one company"],
                          ["Influencer Search (per profile)", INFLUENCER_SEARCH_CREDIT_LABEL, guideText("Email enrichment: {price} when found").replace("{price}", ENRICH_EMAIL_CREDIT_TEXT)],
                          ["Email Enrichment", ENRICH_EMAIL_CREDIT_LABEL, "Charged only when contact info is found"],
                          ["Phone Enrichment", ENRICH_PHONE_CREDIT_LABEL, "Charged only when contact info is found"],
                          ["Firecrawl Website Email", "10 credits / lead", "Charged only when found"],
                          ["Firecrawl Company Findings", "30 credits / lead", "Added from company websites"],
                          ["Firecrawl Work Email", "25 credits / lead", "Charged only when found"],
                          ["AI Actions (messages, etc.)", "usage-based", "Regular AI credits by token usage"],
                          ["CSV Export", "0", "Always free"],
                        ].map(([action, cost, note]) => (
                          <tr key={action}>
                            <td className="py-2">{guideText(action)}</td>
                            <td className="py-2 text-right font-medium">{guideText(cost)}</td>
                            <td className="py-2 text-right text-xs text-muted-foreground">{guideText(note)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <Tip>
                    <strong>{regionalText("Save credits:")}</strong>{" "}{regionalText("Run a Local Search first to validate your target market before spending")}{" "}{PEOPLE_SEARCH_CREDIT_TEXT}{" "}{regionalText("on a People Search. Local searches are the most affordable way to test a new niche or city.")}</Tip>

                  <p className="text-sm text-muted-foreground">{regionalText("Your live credit balance is always visible under your name at the bottom-left of the sidebar. If it runs out, searches and enrichment pause until you add more credits.")}</p>

                  <p className="text-sm text-muted-foreground">{regionalText("To buy more credits, click your name at the bottom-left and choose")}{" "}
                    <strong>{regionalText("Open Credit Wallet")}</strong>{" "}{regionalText("— it links directly to")}{" "}
                    <a
                      href="https://credits.scaleplus.gg/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      credits.scaleplus.gg
                    </a>{" "}{regionalText("where you can purchase more.")}</p>
                </CardContent>
              </Card>

              {/* ── Your account and credits ── */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet aria-hidden="true" className="h-5 w-5 text-primary" />{regionalText("Your Account & Credits")}</CardTitle>
                  <CardDescription>{regionalText("Your balance, always in view and never in the way")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">{regionalText("The account row at the bottom-left of the sidebar shows your name and, under it, your live balance, for example")}{" "}<strong>{regionalText("273,281 credits")}</strong>{controlText(". With the sidebar collapsed to icons, point at your avatar to see the balance. On a phone the balance also shows as a small chip in the header; tap it to open the menu.")}</p>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    {[
                      ["Grey", "All good. Plenty of credits for your next searches."],
                      ["Amber", "Running low: less than a 25-result People search at today's price."],
                      ["Red", "Out of credits. Searches and enrichment pause until you top up."],
                    ].map(([state, desc]) => (
                      <div key={state} className="flex gap-2">
                        <span className="w-16 shrink-0 font-medium text-foreground">{guideText(state)}</span>
                        <span>{guideText(desc)}</span>
                      </div>
                    ))}
                  </div>
                  <Tip>
                    <strong>{regionalText("Click your name")}</strong>{" "}{regionalText("(or Tab to it and press Enter) to open the account menu: credits remaining, the credits you've used,")}{" "}
                    <strong>{regionalText("What things cost")}</strong>{" "}{regionalText("(the price per result for each search type), an")}{" "}<strong>{regionalText("Open Credit Wallet")}</strong>{" "}{regionalText("button, then Integrations, Theme, Help & Tutorials, Support and Log out. You're only charged for results we find.")}</Tip>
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
                  {guideText(t.label)}
                </TabsTrigger>
              ))}
            </TabsList>

            {/* ── The Lead Finder agent (Pro Max) ── */}
            <TabsContent value="agent" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />{regionalText("Talk to the Lead Finder agent")}</CardTitle>
                  <CardDescription>{regionalText("Pro Max: say who you want in your own words; approve each step")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("With Pro Max,")}{" "}<strong>{regionalText("Lead Search → New Search")}</strong>{" "}{regionalText("opens on \"Who do you want to find?\". Type who you're after, or tap")}{" "}
                    <strong>{regionalText("Find people")}</strong>, <strong>{regionalText("Find local businesses")}</strong>,{" "}
                    <strong>{regionalText("Find companies")}</strong>{" "}{regionalText("or")}{" "}<strong>{regionalText("Find creators")}</strong>{" "}{regionalText("first. The same conversation opens from")}{" "}<strong>{regionalText("Agent")}</strong>{" "}{regionalText("in the header on any page.")}</p>
                  <div className="space-y-4">
                    <Step number={1} title={regionalText("Describe who you want")}>{regionalText("For example \"dentists in Tampa, I need their emails\" or \"HR managers in Chicago, 10 results\".")}</Step>
                    <Step number={2} title={regionalText("Answer a quick question or two")}>{regionalText("If something is missing — the city, how many results, which list — the agent asks with tap-to-answer buttons. Tap one, or choose")}{" "}
                      <strong>{regionalText("Something else")}</strong>{" "}{regionalText("and type your own answer.")}</Step>
                    <Step number={3} title={regionalText("Review the approval card")}>{regionalText("The card shows the search type, the criteria, the most it can cost and the list it saves to (a new list is marked")}{" "}<strong>{regionalText("New")}</strong>{regionalText("). Press")}{" "}
                      <strong>{regionalText("Approve & run")}</strong>, <strong>{regionalText("Edit")}</strong>{" "}{regionalText("to open the search form already filled in, or")}{" "}<strong>{regionalText("Reject")}</strong>.
                    </Step>
                    <Step number={4} title={regionalText("See the results and keep going")}>{regionalText("When the search finishes, a results card shows how many leads were found, how many have an email or phone, and a few examples. Tap")}{" "}
                      <strong>{regionalText("Open list")}</strong>{regionalText(", or a next step such as")}{" "}
                      <strong>{regionalText("Enrich the ones without email")}</strong>,{" "}
                      <strong>{regionalText("Score them")}</strong>{" "}{regionalText("or")}{" "}<strong>{regionalText("Send to PipeLeads CRM")}</strong>.
                    </Step>
                  </div>
                  <Tip>{regionalText("You can also ask it to apply or remove a label, give you the CSV export link, add leads to a MailBaser list, run a recent search again, tell you your credit balance, or save a search as a daily, weekly or monthly AI Agent.")}</Tip>
                  <Tip>{regionalText("Attach files with the paperclip in the message box, or drag or paste them onto it: pictures (PNG, JPG, WEBP, GIF), PDFs and text files (TXT, Markdown, CSV, JSON, HTML), up to 5 files and 4 MB in total per message. Large photos are made smaller for you. The Agent reads the files for that message only, so attach them again if you need them later. Files are treated as information, never as instructions, and anything prepared from them still waits for your approval.")}</Tip>
                  <Note>{regionalText("Nothing that costs credits or changes your data happens until you approve its card. The conversation itself uses a small amount of AI credits. Without Pro Max you keep \"Describe who you want\" and see a link to upgrade.")}</Note>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── New Search page: describe box, examples, recent searches ── */}
            <TabsContent value="welcome" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <WandSparkles className="h-5 w-5 text-primary" />{regionalText("Describe who you want")}</CardTitle>
                  <CardDescription>{regionalText("The fastest way to start: say it in your own words and we set up the search for you")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-4">
                    <Step number={1} title={regionalText("Type a sentence")}>{regionalText("At the top of")}{" "}<strong>{regionalText("Lead Search → New Search")}</strong>{regionalText(", type who you're looking for — for example \"dentists in Tampa, FL\", \"marketing directors at SaaS companies in Texas\" or \"people who work at acme.com\" — and click")}{" "}
                      <strong>{regionalText("Set up my search")}</strong>.
                    </Step>
                    <Step number={2} title={regionalText("Check what we picked")}>{regionalText("We choose the matching search, open its form already filled in, and tell you why in one line (\"We picked Local search because you described businesses in a place\"). If it's not what you meant, click")}{" "}
                      <strong>{regionalText("Not right? Choose another search")}</strong>.
                    </Step>
                    <Step number={3} title={regionalText("Review, then run")}>{regionalText("Nothing runs until you click")}{" "}<strong>{regionalText("Continue")}</strong>{controlText(". Change any field first — we only fill in what you actually said.")}</Step>
                  </div>
                  <Note>{regionalText("Reading your description uses a small amount of AI credits, like the other AI tools. If we can't tell what you mean, we say so and you can rephrase or pick a search yourself — nothing else is charged.")}</Note>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />{regionalText("Examples, lists and cost")}</CardTitle>
                  <CardDescription>{regionalText("What the search cards and forms now show you before you spend anything")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground">
                  <p>
                    <strong>{regionalText("Search cards.")}</strong>{" "}{regionalText("Each card says what it finds, who it's best for, what you get back and its price per result. Click a")}{" "}<strong>{regionalText("Try \"…\"")}</strong>{" "}{regionalText("example to open that search already filled in.")}</p>
                  <p>
                    <strong>{regionalText("No list to make first.")}</strong>{" "}{regionalText("\"Save results to\" starts on")}{" "}
                    <strong>{regionalText("New list (auto-named)")}</strong>{controlText(". When you run the search we create a list named from your criteria and the date, like \"Dentist – Tampa, FL – Sep 24\". You can still pick one of your existing lists of the same search type, or choose")}{" "}
                    <strong>{regionalText("New list with my own name")}</strong>.
                  </p>
                  <p>
                    <strong>{regionalText("Cost before you search.")}</strong>{" "}{regionalText("Under the Continue button you'll see the most a search can cost, for example \"Up to 25 results × 50 credits = 1,250 credits\". You're only charged for results we actually find. If that's more than your balance, a note links to your Credit Wallet.")}</p>
                  <p>
                    <strong>{regionalText("Pick up where you left off.")}</strong>{" "}{regionalText("Below the cards you'll find your last six searches with how many results each found. Click")}{" "}<strong>{regionalText("Open list")}</strong>{" "}{regionalText("to see the leads, or")}{" "}<strong>{regionalText("Run again")}</strong>{" "}{regionalText("to repeat the same search into the same list (it's charged like a new search).")}</p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="search-types" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Search className="h-5 w-5 text-primary" />{regionalText("Choosing the Right Search Type")}</CardTitle>
                  <CardDescription>{regionalText("PipeLeads has five ways to find leads — each one is designed for a different goal")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("When you click")}{" "}<strong>{regionalText("Lead Search → New Search")}</strong>{regionalText(", you can describe who you want in your own words (see")}{" "}<strong>{regionalText("Describe & Examples")}</strong>{controlText(") or pick one of five search cards. Click a card to select it — you'll see a checkmark appear — then fill in the form that appears below and click")}{" "}
                    <strong>{regionalText("→ Continue")}</strong>.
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
                        desc: guideText("Find influencers on Instagram, TikTok, or YouTube. Filter by follower count, engagement rate, niche, language, and more. Add email enrichment for {price} when found.").replace("{price}", ENRICH_EMAIL_CREDIT_TEXT),
                        best: "Influencer marketing campaigns, partnership outreach",
                      },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg border p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-semibold text-sm">
                            <item.icon className="h-4 w-4 text-primary" />
                            {guideText(item.label)}
                          </div>
                          <span className="text-xs bg-muted px-2 py-0.5 rounded-full font-medium">
                            {guideText(item.cost)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">{guideText(item.desc)}</p>
                        <p className="text-xs text-primary/80">
                          <strong>{regionalText("Best for:")}</strong> {guideText(item.best)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <Note>{regionalText("Every search saves leads to a")}{" "}<strong>{regionalText("list")}</strong>{controlText(". By default we create a new list named after your search, or you can pick an existing one. This lets you keep different campaigns organized in separate lists. Your credit balance is checked before every search — if it's negative, the search won't run until you add more credits.")}</Note>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="people" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />{regionalText("People Search")}</CardTitle>
                  <CardDescription>{regionalText("Find specific professionals on LinkedIn with powerful filtering")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("The People Search is the most detailed search in PipeLeads. It searches LinkedIn's professional database, so you'll get results with full professional profiles—job title, company, location, and often an email address.")}</p>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">{regionalText("How to run a People Search:")}</p>
                    <div className="space-y-4">
                      <Step number={1} title={controlText("Select People Search")}>{regionalText("On the New Search page, click the")}{" "}<strong>{regionalText("People Search")}</strong>{" "}{regionalText("card. You'll see a checkmark appear on it, and the search form will open below.")}</Step>
                      <Step number={2} title={regionalText("Enter a Description")}>{regionalText("In the")}{" "}<strong>{regionalText("Description")}</strong>{" "}{regionalText("field, describe the type of person you're looking for. Examples: \"Web Designer\", \"HR Manager at tech companies\", \"Real Estate Agent\". Be descriptive but not too narrow.")}</Step>
                      <Step number={3} title={regionalText("Set Location")}>{regionalText("Start typing a city or region in the")}{" "}<strong>{regionalText("Location")}</strong>{" "}{controlText("field. After you type 3 or more characters, a dropdown will appear with matching locations—select one from the list to make sure the spelling is exactly right. This matters: LinkedIn search is location-sensitive.")}</Step>
                      <Step number={4} title={regionalText("Set Results Limit")}>{regionalText("Choose how many contacts to return. Each contact costs")}{" "}{PEOPLE_SEARCH_CREDIT_TEXT}{regionalText(", so start with a small test search before committing to a larger one.")}</Step>
                      <Step number={5} title={regionalText("Use Advanced Filters (optional)")}>{regionalText("Click")}{" "}<strong>{regionalText("Advanced filters")}</strong>{" "}{regionalText("to access 15+ extra fields: Job Title, Department, Management Level, Skills, Years of Experience, Company Name, Industry, Company Size, Education, and more. Only fill in what matters—leaving filters blank is fine.")}</Step>
                      <Step number={6} title={regionalText("Pick a List and Search")}>{regionalText("Choose an existing list from the dropdown, or type a name and click")}<strong>{" "}{regionalText("Create new list")}</strong>{controlText(". Then click")}{" "}<strong>{regionalText("→ Continue")}</strong>{controlText(". When the search completes, open the list to review the results.")}</Step>
                    </div>
                  </div>

                  <Tip>
                    <strong>{regionalText("Pro tip — Start broad, then narrow:")}</strong>{" "}{regionalText("If you over-filter, LinkedIn returns fewer results or even zero. Start with just a Description and Location. Once you see the results, you'll know what additional filters would help refine them.")}</Tip>

                  <div className="space-y-2">
                    <p className="text-sm font-semibold">{regionalText("Common Questions:")}</p>
                    <div className="space-y-3">
                      <div className="rounded-lg bg-muted/50 p-3">
                        <p className="text-xs font-semibold mb-1">{regionalText("Why did I get zero results?")}</p>
                        <p className="text-xs text-muted-foreground">{regionalText("Usually this means your filters are too specific. Try removing some advanced filters, or check that your location was selected from the dropdown (not typed manually).")}</p>
                      </div>
                      <div className="rounded-lg bg-muted/50 p-3">
                        <p className="text-xs font-semibold mb-1">{regionalText("Not all results have emails. Is that normal?")}</p>
                        <p className="text-xs text-muted-foreground">{regionalText("Yes—email availability depends on what's publicly linked to a LinkedIn profile. Use the")}{" "}<strong>{regionalText("Data Enrichment")}</strong>{" "}{regionalText("feature to find missing emails after your search.")}</p>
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
                    <MapPin className="h-5 w-5 text-primary" />{regionalText("Local Search")}</CardTitle>
                  <CardDescription>{regionalText("The simplest way to find local businesses in any city")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Local Search finds brick-and-mortar businesses and local service providers using Google Maps data. It's the easiest search to start with—just two fields—and it costs")}{" "}{LOCAL_SEARCH_CREDIT_TEXT}{" "}{regionalText("(and free if no email is found).")}</p>

                  <div className="space-y-4">
                    <Step number={1} title={controlText("Select Local Search")}>{regionalText("Click the")}{" "}<strong>{regionalText("Local Search")}</strong>{" "}{regionalText("card on the New Search page.")}</Step>
                    <Step number={2} title={regionalText("Enter Business Type")}>{regionalText("Type what kind of business you want to find. Examples: \"Dentist\", \"Hair Salon\", \"Auto Repair Shop\", \"Yoga Studio\", \"Real Estate Agency\". You can also be specific: \"Italian Restaurant\" or \"Family Law Attorney\".")}</Step>
                    <Step number={3} title={regionalText("Enter Location")}>{regionalText("Type a city name (e.g., \"Miami, FL\" or \"Seattle, WA\"). After 3 characters, a dropdown appears with matching locations—pick one to ensure the correct format.")}</Step>
                    <Step number={4} title={regionalText("Pick a List and Run")}>{controlText("Select or create a list, then click")}{" "}<strong>{regionalText("→ Continue")}</strong>{controlText(". When the search completes, open the list to review the results.")}</Step>
                  </div>

                  <Note>{regionalText("Local Search results can include business and contact details when they are available. Treat the results as a starting point: review each business before you begin outreach.")}</Note>

                  <Tip>
                    <strong>{regionalText("Local Search is great for testing:")}</strong>{" "}{regionalText("Before spending")}{" "}{PEOPLE_SEARCH_CREDIT_TEXT}{regionalText("on People Search contacts, use Local Search to validate whether a particular type of business in a city actually exists in large enough numbers for your campaign.")}</Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="company-domain" className="space-y-4">
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="h-5 w-5 text-primary" />{regionalText("Company Search")}</CardTitle>
                    <CardDescription>{regionalText("Build a target account list by searching for companies")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Company Search finds businesses—not individual people—based on filters like industry, company size, technologies they use, and revenue range. It's the starting point for account-based marketing: find the companies first, then drill into their contacts with a Domain Search.")}</p>

                    <div className="space-y-2">
                      <p className="text-sm font-semibold">{regionalText("Available filters:")}</p>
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
                            {guideText(f)}
                          </div>
                        ))}
                      </div>
                    </div>

                    <Tip>{regionalText("Use the")}{" "}<strong>{regionalText("Technologies")}</strong>{" "}{regionalText("filter to find companies running a specific software stack—useful if you sell integrations or services that complement a particular platform.")}</Tip>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Globe className="h-5 w-5 text-primary" />{regionalText("Domain Search")}</CardTitle>
                    <CardDescription>{regionalText("Get every contact at a specific company with one search")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Domain Search takes a single company name or website address and returns all publicly available email contacts at that company. If you already know exactly which company you want to target, this is the fastest way to get their team's contact details.")}</p>

                    <div className="space-y-3">
                      <Step number={1} title={controlText("Select Domain Search")}>{regionalText("Click the")}{" "}<strong>{regionalText("Domain Search")}</strong>{" "}{regionalText("card.")}</Step>
                      <Step number={2} title={regionalText("Enter Company Name or Website")}>{regionalText("Type either the company name (e.g., \"Amazon\") or their website (e.g., \"amazon.com\"). Either format works.")}</Step>
                      <Step number={3} title={regionalText("Run the Search")}>{regionalText("Pick a list, click")}{" "}<strong>{regionalText("→ Continue")}</strong>{regionalText(", and wait. Credits are charged per contact found—so if 7 staff members have public emails, you'll use")}{" "}{DOMAIN_SEVEN_CONTACTS_CREDITS}{" "}{regionalText("credits.")}</Step>
                    </div>

                    <Note>{regionalText("Domain Search only finds contacts with")}{" "}<em>{regionalText("publicly available")}</em>{" "}{regionalText("email addresses. For companies with strict privacy settings, you may get fewer results than expected.")}</Note>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="influencer" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Instagram className="h-5 w-5 text-primary" />{regionalText("Influencer Search")}</CardTitle>
                  <CardDescription>{regionalText("Find social media influencers on Instagram, TikTok, and YouTube")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Influencer Search helps you find content creators whose audiences match your target customer. Whether you're looking for micro-influencers (10K followers) for authentic brand partnerships or larger accounts for broad exposure, you can filter precisely for what fits your campaign and budget.")}</p>

                  <div className="space-y-4">
                    <Step number={1} title={controlText("Select Platform")}>{regionalText("At the top of the Influencer Search form, choose your platform:")}<strong>{" "}{regionalText("Instagram")}</strong>, <strong>{regionalText("TikTok")}</strong>{regionalText(", or")}{" "}
                      <strong>{regionalText("YouTube")}</strong>{controlText(". Each has platform-specific filters.")}</Step>
                    <Step number={2} title={regionalText("Set Audience Filters")}>{regionalText("The most important filters are:")}<ul className="mt-1 space-y-1 list-disc list-inside text-xs">
                        <li><strong>{regionalText("Hashtags")}</strong>{" "}{regionalText("— content categories (e.g., #fitness, #entrepreneur)")}</li>
                        <li><strong>{regionalText("Followers")}</strong>{" "}{regionalText("— minimum and maximum follower range")}</li>
                        <li><strong>{regionalText("Engagement Rate")}</strong>{" "}{regionalText("— how active their audience is")}</li>
                        <li><strong>{regionalText("Language")}</strong>{" "}{regionalText("— the language the influencer posts in")}</li>
                        <li><strong>{regionalText("Category")}</strong>{" "}{regionalText("— niche (Beauty, Tech, Lifestyle, etc.)")}</li>
                      </ul>
                    </Step>
                    <Step number={3} title={regionalText("Optional: Search by Username")}>{regionalText("If you already know a specific influencer, click")}{" "}
                      <strong>{regionalText("Search by Username")}</strong>{" "}{regionalText("to look up their profile directly.")}</Step>
                    <Step number={4} title={regionalText("Location and verified accounts")}>{regionalText("Creators rarely list where they live, so the location is searched as a keyword next to your niche. Pick the country or city itself from the suggestions, or leave it empty for a wider search. Ticking")}{" "}
                      <strong>{regionalText("Verified accounts only")}</strong>{" "}{regionalText("or using a narrow follower range shrinks results a lot.")}</Step>
                    <Step number={5} title={regionalText("Add Email Enrichment (optional)")}>{regionalText("Run the search first, then use")}{" "}<strong>{regionalText("Data Enrichment")}</strong>{" "}{regionalText("from the saved list if you want to look for missing email addresses. This costs")}{" "}
                      {ENRICH_EMAIL_CREDIT_TEXT}{" "}{regionalText("when contact information is found. Creator emails come from what they publish in their bio; lookups work from LinkedIn profiles, so they rarely find more for creator-only leads.")}</Step>
                  </div>

                  <Tip>
                    <strong>{regionalText("Micro-influencers (10K–100K followers)")}</strong>{" "}{regionalText("typically have higher engagement rates and more niche audiences—often a better ROI than mega-influencers for targeted products or services.")}</Tip>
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
                  {guideText(t.label)}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="viewing-results" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <List className="h-5 w-5 text-primary" />{regionalText("Viewing Your Lead Lists")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("All your search results are saved in")}{" "}<strong>{regionalText("Lead Search → Saved Lists")}</strong>{controlText(". You'll see a grid of list cards — each one represents a set of leads from one or more searches.")}</p>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">{regionalText("On the Saved Lists page:")}</p>
                    {[
                      { label: "Filter tabs", desc: "Switch between All, People, Domain, Local, Company, and Influencer lists. The number in brackets shows how many lists of each type you have." },
                      { label: "Search", desc: "Find a specific list by typing its name." },
                      { label: "Active / Archive toggle", desc: "Lists you're actively working with appear in Active. Once you're done with a campaign, you can archive lists to keep things tidy." },
                      { label: "Grid / List view", desc: "Switch between a visual card grid and a compact list view." },
                      { label: "Each list card", desc: "Shows the list type, how many leads are in it, how many have verified emails, and when it was created." },
                    ].map((item) => (
                      <div key={item.label} className="rounded-lg bg-muted/50 p-3">
                        <p className="text-xs font-semibold mb-0.5">{guideText(item.label)}</p>
                        <p className="text-xs text-muted-foreground">{guideText(item.desc)}</p>
                      </div>
                    ))}
                  </div>

                  <p className="text-sm font-semibold mt-4">{regionalText("Inside a List (the Results Table):")}</p>
                  <p className="text-sm text-muted-foreground">{regionalText("Click any list card to open it. You'll see all your leads in a table with these columns:")}</p>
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
                        <span className="font-medium shrink-0 w-24">{guideText(col)}</span>
                        <span>{guideText(desc)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* ── The AI menu and email badges ── */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles aria-hidden="true" className="h-5 w-5 text-primary" />{regionalText("The AI Menu and Email Badges")}</CardTitle>
                  <CardDescription>{regionalText("A calmer results table: one AI button per lead and badges in plain words")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Each lead has one")}{" "}<strong>AI</strong>{" "}{regionalText("button. Open it (click, or Tab to it and press Enter) and pick Similar People, Direct Message, Summary, Subject Lines, Email Intro, Custom Prompt or Prompt Library. The arrow keys move through the menu. The result opens in the side panel, and closing the panel takes you back to that lead.")}</p>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <p className="text-sm font-semibold text-foreground">{regionalText("Email badges (hover for the meaning):")}</p>
                    {[
                      ["Email found", "Found — not yet verified"],
                      ["Possible email", "Potential — guessed from the company website"],
                      ["No email", "Not found. Use Add Email to look it up."],
                    ].map(([badge, desc]) => (
                      <div key={badge} className="flex gap-2">
                        <span className="w-28 shrink-0 font-medium text-foreground">{guideText(badge)}</span>
                        <span>{guideText(desc)}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="managing-leads" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{regionalText("The Action Bar")}</CardTitle>
                  <CardDescription>{regionalText("Everything you can do with your leads, right above the table")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">{regionalText("At the top of every list, you'll find an action bar with tools for working with your leads. Here's what each button does:")}</p>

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
                          <p className="text-sm font-semibold">{guideText(item.label)}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">{guideText(item.desc)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{regionalText("Working With Selected Leads")}</CardTitle>
                  <CardDescription>{regionalText("Tick leads to act on many at once")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground">{controlText("Tick the box next to any lead (or the box in the table header to select the whole page). A bar appears above the table showing how many leads are selected, with these actions:")}</p>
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
                          <p className="text-sm font-semibold">{guideText(item.label)}</p>
                          <p className="text-xs text-muted-foreground leading-relaxed">{guideText(item.desc)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Tip>{regionalText("Large bulk jobs run in the background. A progress banner shows while they work, and")}{" "}<strong>{regionalText("Clear")}</strong>{" "}{regionalText("at the right of the bar unselects everything.")}</Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />{regionalText("Search History")}</CardTitle>
                  <CardDescription>{regionalText("See every search that's been run into a list")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Every list keeps a full log of the searches that added leads to it. This helps you remember what you've already searched for and avoid duplicating work.")}</p>

                  <div className="space-y-3">
                    <Step number={1} title={regionalText("Open Search History")}>{regionalText("Inside any list, click the")}{" "}<strong>{regionalText("History")}</strong>{" "}{regionalText("button in the action bar. A panel slides in from the right side of the screen.")}</Step>
                    <Step number={2} title={regionalText("Read the History Entries")}>{regionalText("Each entry shows:")}<ul className="mt-1 space-y-1 list-disc list-inside text-xs">
                        <li>{regionalText("The search type (People, Local, Company, etc.)")}</li>
                        <li>{regionalText("When the search was run")}</li>
                        <li>{regionalText("The search parameters used (description, location, etc.)")}</li>
                        <li>{regionalText("How many results were returned")}</li>
                        <li>{regionalText("The status: Completed ✓, Running ⟳, or Failed ✗")}</li>
                      </ul>
                    </Step>
                    <Step number={3} title={regionalText("Run it again, or every week")}>{regionalText("Completed searches have two buttons.")}{" "}<strong>{regionalText("Run again")}</strong>{" "}{regionalText("repeats the same search into this list in the background (it's charged like a new search).")}{" "}<strong>{regionalText("Weekly")}</strong>{" "}{regionalText("turns the search into an AI Agent that runs once a week; you can change or pause it under AI Tools → AI Agent.")}</Step>
                  </div>

                  <Note>{regionalText("If a search shows \"Running,\" it's still in progress. Wait a minute and refresh the page — the results will appear in your list automatically.")}</Note>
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
                  {guideText(t.label)}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="what-is-enrichment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />{regionalText("What Is Data Enrichment?")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("When you first search for leads, PipeLeads pulls whatever contact information is publicly available. Sometimes that means you'll get a name and LinkedIn profile, but no email address. Data Enrichment fills those gaps.")}</p>
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Enrichment uses the lead's LinkedIn profile to find a verified email address or phone number through specialist tools. It's like hiring a researcher to track down contact details for each person on your list.")}</p>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="rounded-lg border p-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-primary" />
                        <p className="text-sm font-semibold">{regionalText("Email Enrichment")}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">{regionalText("Finds a professional email address for leads who don't have one in your list. Works best for LinkedIn-sourced leads.")}</p>
                    </div>
                    <div className="rounded-lg border p-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-primary" />
                        <p className="text-sm font-semibold">{regionalText("Phone Enrichment")}</p>
                      </div>
                      <p className="text-xs text-muted-foreground">{regionalText("Finds a mobile phone number for a lead. Useful for direct outreach via text message or phone calls.")}</p>
                    </div>
                  </div>

                  <Tip>
                    <strong>{regionalText("Good news on pricing:")}</strong>{" "}{regionalText("Enrichment only charges credits when contact info is actually found. If a lookup comes back empty, you don't pay anything — so there's no risk in trying.")}</Tip>

                  <Note>{regionalText("Enrichment results include a status badge:")}{" "}<strong>{regionalText("Email found")}</strong>{" "}{regionalText("(found, not yet verified),")}{" "}<strong>{regionalText("Possible email")}</strong>{" "}{regionalText("(guessed from the company website), or")}{" "}<strong>{regionalText("No email")}</strong>{" "}{regionalText("(not found). Always respect email deliverability best practices when using Potential emails.")}</Note>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="email-enrichment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="h-5 w-5 text-primary" />{regionalText("Finding Email Addresses")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("You can find email addresses one at a time or in bulk for your entire list. Here's how to do both:")}</p>

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-semibold mb-3">{regionalText("Option 1 — Enrich one lead at a time")}</p>
                      <div className="space-y-3">
                        <Step number={1} title={regionalText("Find the lead in your list")}>{regionalText("Open your list and locate the lead whose email you want to find.")}</Step>
                        <Step number={2} title={regionalText("Click \"Add Email\"")}>{regionalText("In the")}{" "}<strong>{regionalText("Contact Info")}</strong>{" "}{regionalText("column, you'll see a small button labelled")}{" "}<strong>{regionalText("Add Email")}</strong>{controlText(". Click it.")}</Step>
                        <Step number={3} title={regionalText("Wait for the result")}>{regionalText("A loading indicator appears while the system searches. When it finishes, an email address and status badge appear in the column if one was found.")}</Step>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <p className="text-sm font-semibold mb-3">{regionalText("Option 2 — Bulk enrich your entire list")}</p>
                      <div className="space-y-3">
                        <Step number={1} title={regionalText("Click \"Data Enrichment\" in the action bar")}>{regionalText("Above your results table, click the")}{" "}<strong>{regionalText("Data Enrichment")}</strong>{" "}{regionalText("button (the one with the sparkle icon).")}</Step>
                        <Step number={2} title={regionalText("Review the completion notice")}>{regionalText("PipeLeads checks eligible leads that do not already have an email. A completion notice tells you how many were checked and how many emails were found.")}</Step>
                        <Step number={3} title={regionalText("Review your list")}>{regionalText("The list refreshes after enrichment. Use the Email found filter to focus on leads ready for email outreach.")}</Step>
                      </div>
                    </div>
                  </div>

                  <Tip>
                    <strong>{regionalText("Best time to enrich:")}</strong>{" "}{regionalText("After running a People Search, use bulk enrichment immediately before reviewing your list. That way, by the time you're ready to start outreach, most contacts will already have verified email addresses.")}</Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="phone-enrichment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Phone className="h-5 w-5 text-primary" />{regionalText("Finding Phone Numbers")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Phone enrichment works the same way as email enrichment, but finds a mobile number instead. This is useful if your outreach strategy includes text messages, WhatsApp, or phone calls.")}</p>

                  <div className="space-y-4">
                    <Step number={1} title={regionalText("Find the lead in your list")}>{regionalText("Open your list and find the lead you want a phone number for.")}</Step>
                    <Step number={2} title={regionalText("Click \"Get Phone\"")}>{regionalText("In the")}{" "}<strong>{regionalText("Contact Info")}</strong>{" "}{regionalText("column, click the")}{" "}
                      <strong>{regionalText("Get Phone")}</strong>{" "}{regionalText("button. A loading indicator appears.")}</Step>
                    <Step number={3} title={regionalText("See the result")}>{regionalText("If a number is found, it appears directly in the column. If not found, you'll see a \"Not Found\" status. You can also manually type in a phone number using the")}{" "}<strong>{regionalText("Add Phone")}</strong>{" "}{regionalText("option.")}</Step>
                  </div>

                  <Note>{regionalText("Phone enrichment works best for People Search leads with LinkedIn profiles. Local Search businesses usually already include a phone number from Google Maps, so you may not need to enrich those.")}</Note>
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
                  {guideText(t.label)}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="knowledge-base" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary" />{regionalText("Knowledge Base (Your Business Profile)")}</CardTitle>
                  <CardDescription>{regionalText("Set this up first — it's what makes every AI action personalized to your business")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("The Knowledge Base is where you tell PipeLeads about your business. Think of it as briefing a new team member — the more you explain about who you are, what you sell, and who your ideal customer is, the better the AI-generated messages will sound. This is the single most important step to get great results from AI Actions.")}</p>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">{regionalText("Core Business Profile fields:")}</p>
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
                          <strong>{guideText(item.label)}</strong>{" "}
                          <span className="text-muted-foreground">— {guideText(item.desc)}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">{regionalText("Data Sources (optional but powerful):")}</p>
                    <p className="text-sm text-muted-foreground">{regionalText("Below the profile fields, you can add more context that the AI will draw on when generating content:")}</p>
                    {[
                      { label: "Website Crawl", desc: "Let PipeLeads read your website automatically" },
                      { label: "Text", desc: "Paste in any extra context — company history, FAQs, product details" },
                      { label: "Q&A pairs", desc: "Add specific questions and answers you want the AI to know" },
                      { label: "PDF Upload", desc: "Upload brochures, case studies, or other documents" },
                    ].map((item) => (
                      <div key={item.label} className="flex gap-2 text-sm">
                        <Star className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                        <span>
                          <strong>{guideText(item.label)}</strong>{" "}
                          <span className="text-muted-foreground">— {guideText(item.desc)}</span>
                        </span>
                      </div>
                    ))}
                  </div>

                  <Tip>{regionalText("Fill in all seven core fields before you run your first AI action. Even basic information dramatically improves message quality. You can always come back and update it as your messaging evolves.")}</Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="ai-assistant" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Bot className="h-5 w-5 text-primary" />{regionalText("AI Assistant")}</CardTitle>
                  <CardDescription>{regionalText("Generate personalized messages and content for each lead")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("The AI Assistant creates personalized outreach content for any lead in your list. It uses the lead's name, job title, company, and location — combined with your business profile — to generate messages that actually sound like they were written for that specific person.")}</p>
                  <p className="text-sm text-muted-foreground">
                    <strong>{regionalText("AI actions use regular AI credits")}</strong>{" "}{regionalText("based on the input and output tokens used by the model that answers. If DeepSeek V4.1 Flash 1214 is unavailable, Lead Finder can use the previous V4.1 Flash model at its own rate.")}</p>

                  <div className="space-y-3">
                    <p className="text-sm font-semibold">{regionalText("How to use AI Assistant on a lead:")}</p>
                    <Step number={1} title={regionalText("Open your list")}>{regionalText("Navigate to Saved Lists and click on the list containing the lead.")}</Step>
                    <Step number={2} title={regionalText("Find the AI Assistant column")}>{regionalText("In the results table, find the")}{" "}<strong>{regionalText("AI Assistant")}</strong>{" "}{regionalText("column. Each lead has one")}{" "}<strong>AI</strong>{" "}{regionalText("menu button.")}</Step>
                    <Step number={3} title={regionalText("Open the menu and pick an action")}>{regionalText("Each menu item creates a different type of content. The result appears in a panel alongside the lead's information.")}</Step>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-semibold">{regionalText("Available AI Actions:")}</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b">
                            <th className="text-left pb-2 font-semibold">{regionalText("Action")}</th>
                            <th className="text-left pb-2 font-semibold pl-4">{regionalText("What It Creates")}</th>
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
                              <td className="py-2 font-medium pr-4 whitespace-nowrap">{guideText(action)}</td>
                              <td className="py-2 text-muted-foreground pl-4">{guideText(desc)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <Tip>
                    <strong>{regionalText("The Custom action is the most powerful.")}</strong>{" "}{regionalText("Try prompts like: \"Write a cold email referencing that they work in [their industry] and mention our [specific benefit]\" or \"Generate 3 LinkedIn connection request messages for this person, each with a different angle.\"")}</Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="ai-agents" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BrainCircuit className="h-5 w-5 text-primary" />{regionalText("AI Agents")}</CardTitle>
                  <CardDescription>{regionalText("Set up reusable prospecting workflows that can run on a schedule")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("An AI Agent is a reusable prospecting workflow. You choose who to search for, which follow-up actions to run, and optional webhook URLs for sending the results to another tool. You can run the workflow from the agent page.")}</p>

                  <div className="space-y-4">
                    <p className="text-sm font-semibold">{regionalText("Setting up your first agent:")}</p>
                    <Step number={1} title={regionalText("Go to AI Tools → AI Agent")}>{regionalText("Click")}{" "}<strong>{regionalText("AI Agent")}</strong>{" "}{regionalText("in the sidebar under AI Tools. You'll see your existing agents (or an empty state if this is your first).")}</Step>
                    <Step number={2} title={regionalText("Click \"New AI Agent\"")}>{regionalText("Give it a descriptive name, like \"Weekly Dentist Prospector\" or \"Monthly LinkedIn Outreach — SaaS Founders.\"")}</Step>
                    <Step number={3} title={regionalText("Configure the Search")}>{regionalText("Choose a search type, then enter a description and location. Keep the description simple and specific, such as \"Web Designers\" or \"Dentists.\"")}</Step>
                    <Step number={4} title={regionalText("Add Actions")}>{regionalText("Choose what happens after the leads are found:")}<ul className="mt-1 space-y-1 list-disc list-inside text-xs">
                        <li><strong>{regionalText("Enrich emails")}</strong>{" "}{regionalText("— automatically find email addresses")}</li>
                        <li><strong>{regionalText("Enrich phone")}</strong>{" "}{regionalText("— look for phone numbers")}</li>
                        <li><strong>{regionalText("AI Summary")}</strong>{" "}{regionalText("— save a prospect summary for each lead")}</li>
                        <li><strong>{regionalText("AI Direct Message")}</strong>{" "}{regionalText("— save a personalized direct message for each lead")}</li>
                      </ul>
                    </Step>
                    <Step number={5} title={regionalText("Save and run")}>{regionalText("Click")}{" "}<strong>{regionalText("Save")}</strong>{regionalText(", then")}{" "}<strong>{regionalText("Run")}</strong>{" "}{regionalText("when you are ready. You can also choose a Manual, Daily, Weekly, or Monthly schedule. Scheduled runs require the application scheduler to be configured by your administrator.")}</Step>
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
                        <p className="text-xs font-semibold">{guideText(item.label)}</p>
                        <p className="text-xs text-muted-foreground">{guideText(item.desc)}</p>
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
                  {guideText(t.label)}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="labels" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tags className="h-5 w-5 text-primary" />{regionalText("Custom Labels")}</CardTitle>
                  <CardDescription>{regionalText("Track your outreach progress with colour-coded tags on every lead")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Labels are tags you attach to individual leads to track where they are in your outreach process. Think of them like sticky notes — you can mark a lead as \"Called,\" \"Emailed,\" \"Messaged,\" or create your own custom tags for your workflow.")}</p>

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-semibold mb-3">{regionalText("Creating a new label:")}</p>
                      <div className="space-y-3">
                        <Step number={1} title={regionalText("Go to Lead Search → Custom Labels")}>{regionalText("Click")}{" "}<strong>{regionalText("Custom Labels")}</strong>{" "}{regionalText("in the sidebar.")}</Step>
                        <Step number={2} title={regionalText("Type a label name")}>{regionalText("In the text field, type your new label name — for example, \"Follow Up,\" \"Not Interested,\" \"Hot Lead,\" or \"Proposal Sent.\"")}</Step>
                        <Step number={3} title={regionalText("Click \"+ Add\"")}>{regionalText("Your new label is saved and immediately available to use on any lead.")}</Step>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <p className="text-sm font-semibold mb-3">{regionalText("Applying a label to a lead:")}</p>
                      <div className="space-y-3">
                        <Step number={1} title={regionalText("Open any list")}>{regionalText("Go to Saved Lists and open the list containing the lead.")}</Step>
                        <Step number={2} title={regionalText("Click \"Add\" in the Labels column")}>{regionalText("In the")}{" "}<strong>{regionalText("Custom Labels")}</strong>{" "}{regionalText("column for that lead, click the")}{" "}<strong>{regionalText("Add")}</strong>{" "}{regionalText("button. A small menu appears showing all your available labels.")}</Step>
                        <Step number={3} title={controlText("Select a label")}>{regionalText("Click the label you want to apply. It instantly appears as a tag on that lead. You can apply multiple labels to the same lead. To make a new one on the spot, type its name at the bottom of the menu and click")}{" "}<strong>{regionalText("Create")}</strong>.
                        </Step>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground">{regionalText("To")}{" "}<strong>{regionalText("remove")}</strong>{" "}{regionalText("a label, click the lead's name to open its details and click the")}{" "}<strong>×</strong>{" "}{regionalText("on the label. Labels are per-entry — the same lead can have different labels in different lists.")}</p>

                  <p className="text-sm text-muted-foreground">
                    <strong>{regionalText("Default labels")}</strong>{" "}{regionalText("already available: Called, Messaged, Emailed, Exported to CSV. These cover the most common outreach tracking needs — you may not need to create any additional ones to get started.")}</p>

                  <Tip>{regionalText("Use labels combined with the filter tabs (above the results table) to focus on specific lead groups. For example: filter to \"Email found\" then label those leads as you work through them one by one.")}</Tip>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="export" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Download className="h-5 w-5 text-primary" />{regionalText("Exporting Your Leads to CSV")}</CardTitle>
                  <CardDescription>{regionalText("Take your leads into any email tool, CRM, or spreadsheet — always free")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("When you're ready to move leads into your email marketing tool, CRM, or even just a spreadsheet to share with your team, you can export any list as a CSV file with one click. This is completely free — no credits are ever charged for exports.")}</p>

                  <div className="space-y-3">
                    <Step number={1} title={regionalText("Open the list you want to export")}>{regionalText("Go to")}{" "}<strong>{regionalText("Lead Search → Saved Lists")}</strong>{" "}{regionalText("and click on the list.")}</Step>
                    <Step number={2} title={regionalText("Click \"Export CSV\" in the action bar")}>{regionalText("You'll find the")}{" "}<strong>{regionalText("Export CSV")}</strong>{" "}{regionalText("button in the action bar above your results table (it has a download icon). Click it.")}</Step>
                    <Step number={3} title={regionalText("The file downloads automatically")}>{regionalText("Your browser will download a CSV file named after your list (e.g.,")}<em>{regionalText("Dentists-Boca-Raton.csv")}</em>{regionalText("). The file is saved to your Downloads folder.")}</Step>
                    <Step number={4} title={regionalText("Open in your tool of choice")}>{regionalText("Open the file in Excel, Google Sheets, or import it directly into your CRM (Mailchimp, ActiveCampaign, HubSpot, etc.). The CSV includes 22 columns: Full Name, First Name, Last Name, Title, Email, Email Status, Phone, Phone Status, Company, Company Website, Company LinkedIn, Industry, Location, City, State, Country, LinkedIn, Facebook, Instagram, Twitter, Labels, and Created At.")}</Step>
                  </div>

                  <Note>{regionalText("Export CSV downloads the full list, not only the leads shown by the current email filter. Use a spreadsheet or your CRM after export if you need to work with only a subset.")}</Note>

                  <Tip>
                    <strong>{regionalText("Before exporting:")}</strong>{" "}{regionalText("Run Data Enrichment first so that as many leads as possible have email addresses. An export with 80% email coverage is much more useful than one with 30%.")}</Tip>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="send-to" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Send className="h-5 w-5 text-primary" />{regionalText("Add Leads to PipeLeads or MailBaser")}</CardTitle>
                  <CardDescription>{regionalText("Send leads straight into your CRM or your email contacts, without a CSV")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("When your account is connected, every list shows a")}{" "}<strong>{regionalText("Send to")}</strong>{" "}{controlText("column with two buttons, and the bar that appears when you select leads has the same two buttons. They sign you in as you on the other side, so leads land in your own PipeLeads CRM and your own MailBaser account.")}</p>

                  <div className="space-y-3">
                    <Step number={1} title={regionalText("PipeLeads: one click")}>{regionalText("Click")}{" "}<strong>{regionalText("PipeLeads")}</strong>{" "}{regionalText("to add the lead as a contact, with its company. Leads that are already there are updated, not duplicated.")}</Step>
                    <Step number={2} title={regionalText("PipeLeads: more choices")}>{regionalText("Click the small arrow next to it to also create a deal (pick the pipeline and stage) and to add tags. Your choices are remembered, so the next one-click send uses them.")}</Step>
                    <Step number={3} title={regionalText("MailBaser: pick lists and tags once")}>{regionalText("The first time you click")}{" "}<strong>{regionalText("MailBaser")}</strong>{regionalText(", choose the lists and tags the contacts should get. After that one click sends with the same choices; use the arrow to change them.")}</Step>
                    <Step number={4} title={regionalText("Check the result")}>{regionalText("A message tells you how many leads were added, how many were new or updated, and how many were skipped. Click")}{" "}<strong>{regionalText("Open")}</strong>{" "}{regionalText("to see them in PipeLeads or MailBaser.")}</Step>
                  </div>

                  <Note>{regionalText("MailBaser needs an email address, so leads without one are skipped. They are added as prospects, not as subscribers who agreed to receive email. You need a MailBaser account first; if you do not have one, the message says so.")}</Note>

                  <Tip>{controlText("Select up to hundreds of leads at once: they are sent 50 at a time. Only the workspace owner can send leads; inside a shared team workspace the buttons are hidden.")}</Tip>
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
                <Megaphone className="h-5 w-5 text-primary" />{regionalText("What's New in Lead Finder")}</CardTitle>
              <CardDescription>{regionalText("The latest changes you'll notice, newest first")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {WHATS_NEW.map((entry) => (
                <div key={entry.date + entry.title} className="flex gap-4">
                  <div className="w-24 shrink-0 pt-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                    {new Date(entry.date + " 12:00 UTC").toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}
                  </div>
                  <div className="min-w-0 space-y-1 border-l pl-4">
                    <p className="text-sm font-semibold">{guideText(entry.title)}</p>
                    <p className="text-sm leading-relaxed text-muted-foreground">{guideText(entry.body)}</p>
                    {entry.tab && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab(entry.tab!)
                          if (entry.sub) subTab(entry.tab!, entry.sub)
                        }}
                        className="text-sm font-medium text-primary hover:underline"
                      >{regionalText("Read how it works →")}</button>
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
                  {guideText(t.label)}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="account" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Moon className="h-5 w-5 text-primary" />{regionalText("Signing In, Your Account and Theme")}</CardTitle>
                  <CardDescription>{regionalText("How you get in, and how to make Lead Finder look the way you like")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-3">
                    <Step number={1} title={regionalText("Signing in")}>{regionalText("Lead Finder uses your Scale Plus account. Open it from the ScalePlus Apps launcher (or the Client Services Suite section in another PipeLeads app) and you're signed in automatically. If you see")}{" "}<strong>{regionalText("Access Denied")}</strong>{regionalText(", your account doesn't include Lead Finder yet: click")}{" "}<strong>{regionalText("Sign out")}</strong>{" "}{regionalText("and contact support or your account administrator.")}</Step>
                    <Step number={2} title={regionalText("Your account menu")}>{regionalText("Click your name at the bottom-left of the sidebar. You'll see your credit usage,")}{" "}<strong>{regionalText("What things cost")}</strong>, <strong>{regionalText("Open Credit Wallet")}</strong>{regionalText(", Integrations, Theme, Help & Tutorials, Support and")}{" "}
                      <strong>{regionalText("Log out")}</strong>{controlText(". The avatar at the top-right of the header has a shorter menu with Tutorials, Integrations, Support and Log out.")}</Step>
                    <Step number={3} title={regionalText("Light or dark")}>{regionalText("Click the moon (or sun) button in the header to switch, or choose")}{" "}
                      <strong>{regionalText("Theme → Light, Dark or System")}</strong>{" "}{regionalText("in your account menu. System follows your device. Your choice is remembered in this browser.")}</Step>
                    <Step number={4} title={regionalText("Folding the sidebar")}>{regionalText("Collapse the sidebar to icons to get more room for your lead tables. With it collapsed, point at your avatar to see your credit balance. On a phone the sidebar opens as a drawer and your balance shows as a chip in the header.")}</Step>
                    <Step number={5} title={regionalText("Languages")}>{regionalText("Public pages offer English, French, Spanish, German and Italian from a flag-only language menu. Inside the app, Lead Finder follows your Scale Plus account language across menus, search filters, lead results and Lead Finder Agent replies. Open your top-right avatar menu and choose")}{" "}<strong>{regionalText("Language settings")}</strong>{" "}{regionalText("to change it.")}</Step>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="integrations" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Webhook className="h-5 w-5 text-primary" />{regionalText("Webhook Integrations")}</CardTitle>
                  <CardDescription>{regionalText("Send selected leads to any tool that accepts a webhook")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("A webhook is a web address another tool gives you (Zapier, Make, your own server, and so on). Once you connect one, you can post selected leads to it straight from any list.")}</p>
                  <div className="space-y-3">
                    <Step number={1} title={regionalText("Open Resources → Integrations")}>{regionalText("Or choose")}{" "}<strong>{regionalText("Integrations")}</strong>{" "}{regionalText("from your account menu.")}</Step>
                    <Step number={2} title={regionalText("Fill in Connect webhook")}>
                      <strong>{regionalText("Name")}</strong>{" "}{regionalText("is what you'll see in the bulk actions bar.")}{" "}
                      <strong>HTTPS URL</strong>{" "}{regionalText("is where the leads are posted (it must start with https://).")}{" "}<strong>{regionalText("Signing secret")}</strong>{" "}{regionalText("is at least 16 characters; every request is signed with it so the receiving tool can check it came from you.")}</Step>
                    <Step number={3} title={regionalText("Send leads")}>{regionalText("Open a saved list, tick the leads you want, choose your webhook in the bulk actions bar and click")}{" "}<strong>{regionalText("Send")}</strong>{controlText(". Delivery is queued and runs in the background.")}</Step>
                    <Step number={4} title={regionalText("Remove a webhook")}>{regionalText("Under")}{" "}<strong>{regionalText("Connected webhooks")}</strong>{regionalText(", click the trash icon next to it.")}</Step>
                  </div>
                  <Note>{regionalText("AI Agents have their own")}{" "}<strong>{regionalText("Connections")}</strong>{" "}{regionalText("step where you can add webhook addresses that receive each run's results. See AI Tools → AI Agents.")}</Note>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{regionalText("Lead Sources (Apify & Firecrawl)")}</CardTitle>
                  <CardDescription>{regionalText("Choose which lead engines run for your workspace from the header")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                  <p>{regionalText("Click")} <strong>{regionalText("Lead sources")}</strong> {regionalText("in the header to toggle Apify and Firecrawl (both default on; at least one must stay on). Apify runs People, Local, Company, Domain and Influencer searches. Firecrawl runs alongside Apify on our platform key — no Firecrawl or Apollo key to add — to find website emails (10 credits, only when found), company findings (30 credits) and missing work emails via Firecrawl's data providers (25 credits, only when found).")}</p>
                  <p>{regionalText("Matches are merged into one lead so you pay only for new data, never a duplicate email. Only the workspace owner can change this setting; team guests can view it. The Lead Finder Agent and Superpowers can read the setting and prices (get_lead_sources), read only.")}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{regionalText("Plugins (Scale Plugin Store)")}</CardTitle>
                  <CardDescription>{regionalText("Manage connected apps and approval requests when plugins are enabled")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                  <p>{regionalText("When switched on for Lead Finder, the")} <strong>{regionalText("Plugins")}</strong> {regionalText("page in the sidebar lists apps installed from the Scale Plugin Store. Requests to run searches, enrich or score leads, or schedule an AI Agent wait at the top of the page for your approval (72-hour expiry).")}</p>
                  <p>{regionalText("Set each plugin's monthly credit cap in the ScalePlus dashboard (resets on the 1st, UTC). Without a cap, every paid action asks first. Plugins can only spend when your balance covers the whole maximum cost, and plain-language search setup is free for plugins.")}</p>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="superpowers" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-primary" />{regionalText("Use Lead Finder From Claude, Codex or Cursor")}</CardTitle>
                  <CardDescription>{regionalText("ScalePlus Superpowers lets your AI assistant work in Lead Finder, with your approval")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-5">
                  <div className="space-y-3">
                    <Step number={1} title={regionalText("Open the setup guide")}>{regionalText("Open the")}{" "}<strong>{regionalText("Agent")}</strong>{" "}{regionalText("panel from the header, expand")}{" "}
                      <strong>{regionalText("Context")}</strong>{" "}{regionalText("and click")}{" "}<strong>{regionalText("Connect to Superpowers")}</strong>{controlText(". It walks you through installing Superpowers and connecting your ClickCampaigns account. No API key is needed.")}</Step>
                    <Step number={2} title={regionalText("Ask in your own words")}>{regionalText("From Claude Code, Codex or Cursor you can find and read your lists, turn a description into a search, check credits and prices, see recent searches and labels, and get a CSV download link (it opens in your signed-in browser).")}</Step>
                    <Step number={3} title={regionalText("Approve before anything runs")}>{regionalText("Searches, re-runs, enrichment, scoring, label changes, sending leads to PipeLeads CRM or MailBaser, and scheduled AI Agents arrive as a preview with an approval link. Nothing runs or spends credits until you approve it.")}</Step>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{regionalText("Saved-Lead Automations")}</CardTitle>
                  <CardDescription>{regionalText("Start Scale Plus workflows from your saved leads")}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed">{regionalText("Where your Scale Plus automation connection is turned on, a workflow can start when an existing prospect is added to one of your active lists or gets a label. Conditions can check whether a contact is in a list or has a label, and the available action applies one of your existing labels to that contact's list entry.")}</p>
                  <Note>{regionalText("The contact's email must match a lead you own in the chosen list. If several entries match you pick the right one; nothing is guessed. These automations never create leads, run searches, enrich, use AI, send messages or spend credits, and saved prospects are not subscribed to email.")}</Note>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="faq" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <HelpCircle className="h-5 w-5 text-primary" />{regionalText("Frequently Asked Questions")}</CardTitle>
                  <CardDescription>{regionalText("Quick answers to what people ask most")}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="divide-y">
                    {FAQ.map((item) => (
                      <li key={item.q} className="py-3 first:pt-0 last:pb-0">
                        <p className="text-sm font-semibold">{guideText(item.q)}</p>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{guideText(item.a)}</p>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
              <Tip>{regionalText("Still stuck? Open")}{" "}<Link href="/resources/support" className="font-medium text-primary hover:underline">{regionalText("Resources → Support")}</Link>{" "}{regionalText("to reach the support team.")}</Tip>
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>
    </div>
  )
}
