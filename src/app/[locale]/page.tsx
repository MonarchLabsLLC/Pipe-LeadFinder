import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LandingPage } from "@/components/marketing/landing-page"
import { MARKETING_LOCALES, isMarketingLocale } from "@/lib/localization/message"
import { marketingMessages } from "@/lib/localization/marketing-copy"
import { marketingMetadata } from "@/lib/localization/marketing-metadata"

type Props = { params: Promise<{ locale: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return MARKETING_LOCALES.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isMarketingLocale(locale)) notFound()
  return {
    ...(await marketingMetadata(locale)),
    robots: { index: false, follow: true },
  }
}

export default async function LocalizedLanding({ params }: Props) {
  const { locale } = await params
  if (!isMarketingLocale(locale)) notFound()
  return <div lang={locale}><LandingPage messages={marketingMessages[locale]} /></div>
}
