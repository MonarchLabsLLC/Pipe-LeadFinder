import { type AppLocale } from "./message"
import { publicLocales } from "./public-regions"

const preferenceKey = "pipeleads-public-language"

export function rememberPublicLanguage(locale: AppLocale) {
  try { localStorage.setItem(preferenceKey, locale) } catch { /* Storage is optional. */ }
}

export function browserLanguage(): AppLocale {
  let saved: string | null = null
  try { saved = localStorage.getItem(preferenceKey) } catch { /* Storage is optional. */ }
  const explicit = publicLocales.find(code => code === saved)
  if (explicit) return explicit
  for (const language of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const base = language.toLowerCase().split("-")[0]
    const supported = publicLocales.find(code => code === base)
    if (supported) return supported
  }
  return "en"
}

export function signInLanguage(): AppLocale {
  if (document.referrer) {
    const referrer = new URL(document.referrer)
    if (referrer.origin === location.origin) {
      const regionalPage = publicLocales.find(code => code !== "en" && referrer.pathname === "/" + code)
      if (regionalPage) return regionalPage
    }
  }
  return browserLanguage()
}
