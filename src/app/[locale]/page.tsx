import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LandingPage } from "@/components/marketing/landing-page"
import { MARKETING_LOCALES, isMarketingLocale } from "@/lib/localization/message"
import { marketingMessages } from "@/lib/localization/marketing-copy"

type Props = { params: Promise<{ locale: string }> }

const names = { fr: "Français", es: "Español", de: "Deutsch", it: "Italiano" }
export const dynamicParams = false

export function generateStaticParams() {
  return MARKETING_LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isMarketingLocale(locale)) notFound()
  return {
    title: { absolute: `PipeLeadFinder | ${names[locale]}` },
    robots: { index: false, follow: true },
  }
}

export default async function LocalizedLanding({ params }: Props) {
  const { locale } = await params
  if (!isMarketingLocale(locale)) notFound()
  return <div lang={locale}><LandingPage messages={marketingMessages[locale]} /></div>
}
