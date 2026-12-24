/**
 * The plain-English copy for each search: what the choice says, an everyday
 * example and how it is priced. Listed easiest first.
 */

import { Building2, Globe, MapPin, Star, Users, type LucideIcon } from "lucide-react"
import { SearchType } from "@/generated/prisma/enums"
import type { PipeLeadsCreditAction } from "@/lib/pipeleads-credit-pricing"

export interface SearchGuideEntry {
  type: SearchType
  /** Short name used in badges and explanations ("Local search"). */
  name: string
  /** The choice in "What are you looking for?" and the form's heading. */
  headline: string
  /** One everyday example, under the choice. */
  hint: string
  icon: LucideIcon
  creditAction: PipeLeadsCreditAction
  /** Extra line under the cost estimate, when a search bills differently. */
  costNote?: string
}

export const SEARCH_GUIDE: SearchGuideEntry[] = [
  {
    type: SearchType.LOCAL,
    name: "Local search",
    headline: "Find local businesses",
    hint: "Like dentists, gyms or roofers in one town",
    icon: MapPin,
    creditAction: "search:local",
    costNote: "Businesses without an email are free.",
  },
  {
    type: SearchType.PEOPLE,
    name: "People search",
    headline: "Find people by their job",
    hint: "Like office managers in Tampa, or HR directors at hospitals",
    icon: Users,
    creditAction: "search:people",
  },
  {
    type: SearchType.COMPANY,
    name: "Company search",
    headline: "Find companies",
    hint: "Like marketing agencies with 11 to 50 staff",
    icon: Building2,
    creditAction: "search:company",
  },
  {
    type: SearchType.DOMAIN,
    name: "Domain search",
    headline: "Find people at one company",
    hint: "When you already know the company's name or website",
    icon: Globe,
    creditAction: "search:domain",
  },
  {
    type: SearchType.INFLUENCER,
    name: "Influencer search",
    headline: "Find social media creators",
    hint: "People who post on Instagram, TikTok or YouTube",
    icon: Star,
    creditAction: "search:influencer",
  },
]

export const SEARCH_GUIDE_BY_TYPE = Object.fromEntries(
  SEARCH_GUIDE.map((entry) => [entry.type, entry])
) as Record<SearchType, SearchGuideEntry>

/** Rotating placeholders of the "Describe who you want" box. */
export const DESCRIBE_EXAMPLES = [
  "dentists in Tampa, FL",
  "marketing directors at SaaS companies in Texas",
  "fitness creators on Instagram with 10k–100k followers",
  "people who work at acme.com",
  "marketing agencies with 11–50 employees",
] as const

export const EMPLOYEE_COUNT_OPTIONS = [
  { value: "1-10", label: "1-10" },
  { value: "11-50", label: "11-50" },
  { value: "51-200", label: "51-200" },
  { value: "201-500", label: "201-500" },
  { value: "501-1000", label: "501-1,000" },
  { value: "1001-5000", label: "1,001-5,000" },
  { value: "5001-10000", label: "5,001-10,000" },
  { value: "10001+", label: "10,001+" },
] as const
