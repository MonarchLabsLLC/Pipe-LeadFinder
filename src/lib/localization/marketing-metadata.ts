import type { Metadata } from "next"
import { getGT, initializeGT, withGT } from "gt-node"
import { alternateLanguages, publicUrl, regions } from "./public-regions"
import type { AppLocale, MarketingLocale } from "./message"

const translations = {
  fr: () => import("../../_gt/fr.json"),
  es: () => import("../../_gt/es.json"),
  de: () => import("../../_gt/de.json"),
  it: () => import("../../_gt/it.json"),
}

initializeGT({
  defaultLocale: "en",
  locales: Object.keys(translations),
  loadTranslations: async (locale) => Object.hasOwn(translations, locale)
    ? (await translations[locale as MarketingLocale]()).default
    : {},
})

export function marketingMetadata(locale: AppLocale): Promise<Metadata> {
  return withGT(locale, async () => {
    const gt = await getGT()
    const title = gt("PipeLeads Lead Finder | Find and qualify sales prospects")
    const description = gt("Find sales prospects, review company and contact details, and manage reusable lead lists in PipeLeads Lead Finder.")
    return { title: { absolute: title }, description,
      alternates: { canonical: publicUrl(locale), languages: alternateLanguages },
      robots: { index: true, follow: true },
      openGraph: { type: "website", title, description, url: publicUrl(locale), locale: regions[locale].tag.replace("-", "_") },
      twitter: { card: "summary", title, description },
    }
  })
}
