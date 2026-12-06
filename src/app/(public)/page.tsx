import { LandingPage } from "@/components/marketing/landing-page"

import { marketingMetadata } from "@/lib/localization/marketing-metadata"

export function generateMetadata() { return marketingMetadata("en") }

export default function Home() {
  return <LandingPage />
}
