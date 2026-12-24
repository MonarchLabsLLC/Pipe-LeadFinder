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
  // Keep the server and first client render identical. Read the browser language only after hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setSignInLocale(signInLanguage()), [])
  const verified = data?.authProvider === "keycloak"
  const [central, setCentral] = useState<{id:string; locale:AppLocale}>()
  const locale = userId && central?.id === userId ? central.locale : data?.uiLocale ? accountToAppLocale(data.uiLocale) : signInLocale
  useEffect(() => {
    if (!verified || !userId) return
    let last = -Infinity
    let lastToken: string | undefined
    let deferred: number | undefined
    let request: AbortController | undefined
    const cancelDeferred = () => {
      window.clearTimeout(deferred)
      deferred = undefined
    }
    async function refresh() {
      const token = getToken()
      if (!token || document.hidden) return
      const remaining = 60_000 - (Date.now() - last)
      if (token === lastToken && remaining > 0) {
        if (deferred === undefined) deferred = window.setTimeout(() => {
          deferred = undefined
          void refresh()
        }, remaining)
        return
      }
      cancelDeferred()
      request?.abort()
      const controller = new AbortController()
      request = controller
      lastToken = token
      last = Date.now()
      try {
        const response = await fetch("/api/account/language", {headers: {Authorization: "Bearer " + token}, cache: "no-store", signal: controller.signal})
        if (response.status === 200) {
          const {uiLocale} = await response.json()
          if (!controller.signal.aborted && token === getToken() && userId) setCentral({id: userId, locale:accountToAppLocale(uiLocale)})
        }
      } catch { /* Retain the latest known account choice while offline. */ }
      finally {
        // The server caches the upstream result for a minute from receipt of the request.
        if (!controller.signal.aborted) last = Date.now()
      }
    }
    const onVisibility = () => {
      if (document.hidden) cancelDeferred()
      else void refresh()
    }
    void refresh()
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("focus", refresh)
    window.addEventListener("pipeleads-auth-ready", refresh)
    return () => {
      cancelDeferred()
      request?.abort()
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("focus", refresh)
      window.removeEventListener("pipeleads-auth-ready", refresh)
    }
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

export function useAccountLocale() {
  return useContext(LocaleContext)
}
