import type { Metadata } from "next"
import { getGT, initializeGT, withGT } from "gt-node"
import type { MarketingLocale } from "./message"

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

export function marketingMetadata(locale: MarketingLocale): Promise<Metadata> {
  return withGT(locale, async () => {
    const gt = await getGT()
    return {
      title: { absolute: gt("PipeLeads Lead Finder | Find and qualify sales prospects") },
      description: gt("Find sales prospects, review company and contact details, and manage reusable lead lists in PipeLeads Lead Finder."),
    }
  })
}
