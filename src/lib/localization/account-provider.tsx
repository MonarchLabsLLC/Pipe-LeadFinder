"use client"

import { useSectionMessages } from "./feature-copy"
import { createContext, useContext, useEffect, useState } from "react"
import { signInLanguage } from "./browser-language"
import { regions } from "./public-regions"
import { getToken } from "@/lib/keycloak-client"
import { accountToAppLocale, translate, type AppLocale } from "./message"
import { shellMessages } from "./shell-copy"
import { useSession } from "next-auth/react"

const LocaleContext = createContext<AppLocale>("en")

export function AccountLocaleProvider({ children }: { children: React.ReactNode }) {
  const { data } = useSession()
  const userId = data?.user?.id
  const [signInLocale, setSignInLocale] = useState<AppLocale>("en")
  useEffect(() => setSignInLocale(signInLanguage()), [])
  const verified = data?.authProvider === "keycloak"
  const [central, setCentral] = useState<{id:string; locale:AppLocale}>()
  const locale = userId && central?.id === userId ? central.locale : data?.uiLocale ? accountToAppLocale(data.uiLocale) : signInLocale
  useEffect(() => {
    if (!verified || !userId) return
    let last = 0
    const controller = new AbortController()
    async function refresh() {
      const token = getToken()
      if (!token || Date.now() - last < 60_000) return
      last = Date.now()
      try {
        const response = await fetch("/api/account/language", {headers: {Authorization: "Bearer " + token}, cache: "no-store", signal: controller.signal})
        if (response.status === 200) {
          const {uiLocale} = await response.json()
          if (!controller.signal.aborted && userId) setCentral({id: userId, locale:accountToAppLocale(uiLocale)})
        }
      } catch { /* Retain the latest known account choice while offline. */ }
    }
    void refresh()
    window.addEventListener("focus", refresh)
    window.addEventListener("pipeleads-auth-ready", refresh)
    return () => { controller.abort(); window.removeEventListener("focus", refresh); window.removeEventListener("pipeleads-auth-ready", refresh) }
  }, [userId, verified])
  useEffect(() => {
    document.documentElement.lang = regions[locale].tag
  }, [locale])
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useFormattingLocale() { return regions[useContext(LocaleContext)].tag }

export function useShellCopy() {
  const locale = useContext(LocaleContext)
  const messages = shellMessages[locale]
  return <T,>(text: T) => typeof text === "string" ? translate(messages, text) : text
}

export function useFeatureCopy(section: string) {
  const locale = useContext(LocaleContext)
  return useSectionMessages(locale, section)
}
