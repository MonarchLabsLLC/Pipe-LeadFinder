import { notFound } from "next/navigation"
import { Document } from "@/components/layout/document"
import { MARKETING_LOCALES, isMarketingLocale } from "@/lib/localization/message"
import { regions } from "@/lib/localization/public-regions"

export const dynamicParams = false
export function generateStaticParams() { return MARKETING_LOCALES.map(locale => ({ locale })) }

export default async function RegionalLayout({children, params}: {children: React.ReactNode; params: Promise<{locale:string}>}) {
  const { locale } = await params
  if (!isMarketingLocale(locale)) notFound()
  return <Document lang={regions[locale].tag}>{children}</Document>
}
