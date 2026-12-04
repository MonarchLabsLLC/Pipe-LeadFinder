"use client"

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react"
import { usePathname } from "next/navigation"
import { isMarketingPath } from "@/lib/localization/message"
import { KeycloakProvider } from "@/contexts/keycloak-context"

export function SessionProvider({
  children,
  useDevAuth,
}: {
  children: React.ReactNode
  useDevAuth: boolean
}) {
  const pathname = usePathname()
  const isLanding = isMarketingPath(pathname)
  // Public landing pages never mount the Keycloak login gate.
  if (useDevAuth || isLanding) {
    return <NextAuthSessionProvider>{children}</NextAuthSessionProvider>
  }

  // In production, KeycloakProvider initializes keycloak-js (check-sso + silent SSO),
  // verifies the app Keycloak role, then bridges to NextAuth session via signIn().
  return (
    <NextAuthSessionProvider>
      <KeycloakProvider>{children}</KeycloakProvider>
    </NextAuthSessionProvider>
  )
}
