export const MARKETING_LOCALES = ["fr", "es", "de", "it"] as const
export type MarketingLocale = (typeof MARKETING_LOCALES)[number]
export type AppLocale = MarketingLocale | "en"
export type Messages = Readonly<Record<string, string>>

export function isMarketingLocale(value: string): value is MarketingLocale {
  return MARKETING_LOCALES.some((locale) => locale === value)
}

export function isMarketingPath(pathname: string): boolean {
  return pathname === "/" || isMarketingLocale(pathname.replace(/^\/|\/$/g, ""))
}

export function accountToAppLocale(value: unknown): AppLocale {
  switch (value) {
    case "fr-FR": return "fr"
    case "es-ES": return "es"
    case "de-DE": return "de"
    case "it-IT": return "it"
    default: return "en"
  }
}

export function translate(messages: Messages, text: string): string {
  const message = Object.hasOwn(messages, text) ? messages[text] : text
  return message
    .replaceAll("&amp;", "&")
    .replaceAll("&middot;", "·")
    .replaceAll("&mdash;", "—")
    .replaceAll("&ndash;", "–")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
}
