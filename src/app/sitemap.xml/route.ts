import { publicLocales, publicOrigin } from "@/lib/localization/public-regions"
export const dynamic = "force-static"
export function GET() {
  const entries = publicLocales.map(locale => `<sitemap><loc>${publicOrigin}/sitemaps/${locale}.xml</loc></sitemap>`)
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.join("")}</sitemapindex>`, {headers: {"Content-Type": "application/xml; charset=utf-8"}})
}
