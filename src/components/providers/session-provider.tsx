"use client"

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react"
import { AccountLocaleProvider } from "@/lib/localization/account-provider"
import { KeycloakProvider } from "@/contexts/keycloak-context"

export function SessionProvider({
  children,
  useDevAuth,
}: {
  children: React.ReactNode
  useDevAuth: boolean
}) {
  return <NextAuthSessionProvider>
    <AccountLocaleProvider>{useDevAuth ? children : <KeycloakProvider>{children}</KeycloakProvider>}</AccountLocaleProvider>
  </NextAuthSessionProvider>
}
