import Link from "next/link"

const names = { en: "English", fr: "Français", es: "Español", de: "Deutsch", it: "Italiano" }

export function MarketingLanguageLinks() {
  return (
    <nav aria-label="Language" className="flex flex-wrap justify-center gap-x-4 gap-y-1 py-3 text-sm">
      {Object.entries(names).map(([locale, name]) => (
        <Link key={locale} href={locale === "en" ? "/" : `/${locale}`} hrefLang={locale} lang={locale} className="underline-offset-4 hover:underline">
          {name}
        </Link>
      ))}
    </nav>
  )
}
