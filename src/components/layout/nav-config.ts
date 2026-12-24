import {
  BarChart3,
  BookOpen,
  Bookmark,
  Bot,
  BrainCircuit,
  CalendarDays,
  FileSignature,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  ListPlus,
  Puzzle,
  Receipt,
  Search,
  Send,
  Tags,
  Webhook,
  type LucideIcon,
} from "lucide-react"

/**
 * Where PipeLeads Suite (the CRM and ProjectBaser) lives. The sidebar's Client
 * Services Suite section links into it in the same tab, exactly as the Suite links to Lead
 * Finder, so switching apps feels like one product.
 */
export const PIPELEADS_SUITE_URL = (
  process.env.NEXT_PUBLIC_PIPELEADS_SUITE_URL || "https://go.pipeleads.ai"
).replace(/\/+$/, "")

/** Lead Finder's own home, used by the header block and the Client Services Suite section. */
export const LEAD_FINDER_HOME = "/lead-search/new-search"

export type NavItem = { title: string; url: string; icon: LucideIcon }

export type AppItem = NavItem & { key: string; current: boolean }

/** Where the other suite apps are launched from (their ScalePlus launch URLs). */
const SCALEPLUS_LAUNCH = "https://app.scaleplus.gg/app"

/**
 * The suite's seven apps, in the one order every PipeLeads-family app uses. CRM
 * and ProjectBaser go straight to the Suite (the ScalePlus `pipeleads` and
 * `projectbaser` launch slugs open the legacy 1.0 apps); Outreach Agent links
 * directly; the rest launch through ScalePlus. Lead Finder is this app, so it
 * links to its own home.
 */
export const appItems: AppItem[] = [
  { key: "leadfinder", title: "Lead Finder", url: LEAD_FINDER_HOME, icon: Search, current: true },
  {
    key: "outreach",
    title: "Outreach Agent",
    url: "https://outreach.pipeleads.ai/today",
    icon: Send,
    current: false,
  },
  {
    key: "calendarbug",
    title: "CalendarBug",
    url: `${SCALEPLUS_LAUNCH}/calendarbug/launch`,
    icon: CalendarDays,
    current: false,
  },
  {
    key: "pipeleads",
    title: "PipeLeads CRM",
    url: `${PIPELEADS_SUITE_URL}/crm/pipeline`,
    icon: BarChart3,
    current: false,
  },
  {
    key: "invoicer",
    title: "Invoicer",
    url: `${SCALEPLUS_LAUNCH}/invoicer/launch`,
    icon: Receipt,
    current: false,
  },
  {
    key: "docsigner",
    title: "DocSigner",
    url: `${SCALEPLUS_LAUNCH}/docsigner/launch`,
    icon: FileSignature,
    current: false,
  },
  {
    key: "projectbaser",
    title: "ProjectBaser",
    url: `${PIPELEADS_SUITE_URL}/pm/boards`,
    icon: FolderKanban,
    current: false,
  },
]

export const leadSearchItems: NavItem[] = [
  { title: "New Search", url: "/lead-search/new-search", icon: ListPlus },
  { title: "Saved Lists", url: "/lead-search/saved-lists", icon: Bookmark },
  { title: "Custom Labels", url: "/lead-search/custom-labels", icon: Tags },
]

export const aiToolsMenu = {
  title: "AI Tools",
  icon: Lightbulb,
  items: [
    { title: "Knowledge Base", url: "/ai/knowledge-base", icon: BookOpen },
    { title: "AI Assistant", url: "/ai/ai-assistant", icon: Bot },
    { title: "AI Agent", url: "/ai/ai-agent", icon: BrainCircuit },
  ] satisfies NavItem[],
}

/**
 * The Scale Plugin Store's page. Shown only when the build was made with
 * NEXT_PUBLIC_SCALE_PLUGINS_ENABLED=true; the page and its API still check the
 * server's own SCALE_PLUGINS_ENABLED, so the link alone opens nothing.
 */
export const PLUGINS_NAV_ENABLED = process.env.NEXT_PUBLIC_SCALE_PLUGINS_ENABLED === "true"
const pluginsItem: NavItem = { title: "Plugins", url: "/plugins", icon: Puzzle }

export const resourceItems: NavItem[] = [
  { title: "Integrations", url: "/resources/integrations", icon: Webhook },
  ...(PLUGINS_NAV_ENABLED ? [pluginsItem] : []),
  { title: "Support", url: "/resources/support", icon: HelpCircle },
  { title: "Tutorials", url: "/resources/tutorials", icon: GraduationCap },
]

/** Section names used by the breadcrumb, keyed by the first path segment. */
export const sectionLabels: Record<string, string> = {
  "lead-search": "Lead Search",
  ai: "AI Tools",
  resources: "Resources",
  plugins: "Plugins",
}

/** Every page the header can name, for the breadcrumb and the search palette. */
export const pageTitles: Record<string, string> = {
  ...Object.fromEntries(
    [...leadSearchItems, ...aiToolsMenu.items, ...resourceItems].map(
      (item) => [item.url, item.title]
    )
  ),
}

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}
