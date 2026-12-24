import { alternateLanguages, publicLocales, publicUrl } from "@/lib/localization/public-regions"
export const dynamic = "force-static"
export const dynamicParams = false
export function generateStaticParams() { return publicLocales.map(locale => ({ map: locale + ".xml" })) }
export async function GET(_: Request, {params}: {params: Promise<{map: string}>}) {
  const { map } = await params
  const locale = publicLocales.find(code => code + ".xml" === map)
  if (!locale) return new Response(null, { status: 404 })
  const alternates = Object.entries(alternateLanguages).map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`)
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"><url><loc>${publicUrl(locale)}</loc>${alternates.join("")}</url></urlset>`, {headers: {"Content-Type": "application/xml; charset=utf-8"}})
}
