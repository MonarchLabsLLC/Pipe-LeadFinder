"use client"

import { useEffect } from "react"
import { publicLocales, publicPath, regions } from "@/lib/localization/public-regions"
import type { AppLocale } from "@/lib/localization/message"

import { browserLanguage, rememberPublicLanguage } from "@/lib/localization/browser-language"

export function MarketingLanguageLinks({locale}: {locale: AppLocale}) {
  useEffect(() => {
    if (locale !== "en" || location.pathname !== "/") return
    const preferred = browserLanguage()
    if (preferred !== "en") location.replace(publicPath(preferred) + location.search + location.hash)
  }, [locale])
  return <details className="relative">
    <summary aria-label={`${regions[locale].label}: ${regions[locale].name}`} className="list-none [&::-webkit-details-marker]:hidden cursor-pointer whitespace-nowrap rounded-md border px-2 py-2 text-sm">
      <span aria-hidden="true">{regions[locale].flag}</span>
    </summary>
    <nav aria-label={regions[locale].label} className="absolute end-0 z-50 mt-2 grid min-w-40 rounded-md border bg-background p-1 shadow">
      {publicLocales.map(code => <a key={code} href={publicPath(code)} lang={regions[code].tag} hrefLang={regions[code].tag}
        aria-current={locale === code ? "page" : undefined} className="whitespace-nowrap rounded px-3 py-2 text-sm hover:bg-accent"
        onClick={event => {
          event.currentTarget.href = publicPath(code) + location.search + location.hash
          rememberPublicLanguage(code)
        }}>
        <span aria-hidden="true">{regions[code].flag}</span> {regions[code].name} ({regions[code].country})
      </a>)}
    </nav>
  </details>
}
