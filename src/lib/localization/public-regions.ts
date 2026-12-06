import type { AppLocale } from "./message"

export const publicOrigin = "https://app.pipeleads.ai"
export const regions = {
  en: { tag: "en", country: "US", name: "English", flag: "🇺🇸", label: "Language" },
  fr: { tag: "fr-FR", country: "FR", name: "Français", flag: "🇫🇷", label: "Langue" },
  es: { tag: "es-ES", country: "ES", name: "Español", flag: "🇪🇸", label: "Idioma" },
  de: { tag: "de-DE", country: "DE", name: "Deutsch", flag: "🇩🇪", label: "Sprache" },
  it: { tag: "it-IT", country: "IT", name: "Italiano", flag: "🇮🇹", label: "Lingua" },
} as const
export const publicLocales = Object.keys(regions) as AppLocale[]
export function publicPath(locale: AppLocale) { return locale === "en" ? "/" : "/" + locale }
export function publicUrl(locale: AppLocale) { return publicOrigin + publicPath(locale) }
export const alternateLanguages = Object.fromEntries([
  ...publicLocales.map(locale => [regions[locale].tag, publicUrl(locale)]),
  ["x-default", publicUrl("en")],
])
