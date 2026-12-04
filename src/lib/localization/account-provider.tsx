"use client"

import { createContext, useContext } from "react"
import { accountToAppLocale, translate, type AppLocale } from "./message"
import { shellMessages } from "./shell-copy"
import { useSession } from "next-auth/react"

const LocaleContext = createContext<AppLocale>("en")

export function AccountLocaleProvider({ children }: { children: React.ReactNode }) {
  const { data } = useSession()
  const locale = accountToAppLocale(data?.uiLocale)
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useShellCopy() {
  const locale = useContext(LocaleContext)
  const messages = shellMessages[locale]
  return <T,>(text: T) => typeof text === "string" ? translate(messages, text) : text
}
