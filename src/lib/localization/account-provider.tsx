"use client"

import { useSectionMessages } from "./feature-copy"
import { createContext, useContext, useEffect } from "react"
import { usePathname } from "next/navigation"
import { accountToAppLocale, isMarketingLocale, translate, type AppLocale } from "./message"
import { shellMessages } from "./shell-copy"
import { useSession } from "next-auth/react"

const LocaleContext = createContext<AppLocale>("en")

export function AccountLocaleProvider({ children }: { children: React.ReactNode }) {
  const { data } = useSession()
  const pathname = usePathname() ?? "/"
  const segment = pathname.replace(/^\/|\/$/g, "")
  const locale = isMarketingLocale(segment) ? segment : pathname === "/" ? "en" : accountToAppLocale(data?.uiLocale)
  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useShellCopy() {
  const locale = useContext(LocaleContext)
  const messages = shellMessages[locale]
  return <T,>(text: T) => typeof text === "string" ? translate(messages, text) : text
}

export function useFeatureCopy(section: string) {
  const locale = useContext(LocaleContext)
  return useSectionMessages(locale, section)
}
