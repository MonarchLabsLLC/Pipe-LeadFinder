"use client"

import { useCallback, useSyncExternalStore } from "react"
import { translate, type AppLocale, type Messages } from "./message"

const loaded = new Map<string, Messages>()
const loading = new Map<string, Promise<Messages>>()

function loadSection(locale: Exclude<AppLocale, "en">, section: string) {
  const key = locale + "/" + section
  let request = loading.get(key)
  if (!request) {
    request = import(`./feature-catalogs/${locale}/${section}.json`)
      .then((catalog: { default: Messages }) => {
        loaded.set(key, catalog.default)
        return catalog.default
      })
      .finally(() => loading.delete(key))
    loading.set(key, request)
  }
  return request
}

export function useSectionMessages(locale: AppLocale, section: string) {
  const key = locale + "/" + section
  const subscribe = useCallback((notify: () => void) => {
    let active = true
    if (locale !== "en" && !loaded.has(key)) {
      loadSection(locale, section).then(() => {
        if (active) notify()
      }, () => {
        // Keep the English source readable when a language chunk is unavailable.
      })
    }
    return () => { active = false }
  }, [key, locale, section])
  const messages = useSyncExternalStore(subscribe, () => loaded.get(key), () => undefined)
  return useCallback((text: string) => messages ? translate(messages, text) : text, [messages])
}
