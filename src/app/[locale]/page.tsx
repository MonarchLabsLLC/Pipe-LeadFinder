import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LandingPage } from "@/components/marketing/landing-page"
import { isMarketingLocale } from "@/lib/localization/message"
import { marketingMessages } from "@/lib/localization/marketing-copy"
import { marketingMetadata } from "@/lib/localization/marketing-metadata"

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!isMarketingLocale(locale)) notFound()
  return marketingMetadata(locale)
}

export default async function LocalizedLanding({ params }: Props) {
  const { locale } = await params
  if (!isMarketingLocale(locale)) notFound()
  return <LandingPage locale={locale} messages={marketingMessages[locale]} />
}
