import { getAccountLanguage, type AccountLanguage } from "@/lib/localization/account-language"
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { verifyKeycloakToken } from "@/lib/keycloak-verify"
import { prisma } from "@/lib/prisma"
import { syncSsoEmail } from "@/lib/keycloak-email-sync"

// Dev user for local development - bypasses all auth
const DEV_USER = {
  id: "dev-admin-001",
  email: "admin@GrooveDigital.com",
  name: "Dev Admin",
  role: "admin",
} as const

const ADMIN_ROLE_NAMES = new Set([
  "admin",
  "pipeleads_admin",
  "app_pipefinder_admin",
])

function resolveSessionRole(
  claims: Awaited<ReturnType<typeof verifyKeycloakToken>>,
  storedRole?: string | null
) {
  const realmRoles = claims.realm_access?.roles || []
  const resourceRoles = Object.values(claims.resource_access || {}).flatMap(
    (access) => access.roles || []
  )

  const hasAdminRole = [...realmRoles, ...resourceRoles].some((role) =>
    ADMIN_ROLE_NAMES.has(role.toLowerCase())
  )

  return hasAdminRole ? "admin" : storedRole || "user"
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        keycloakToken: { label: "Keycloak Token", type: "text" },
      },
      async authorize(credentials) {
        // ── Dev auto-login ──────────────────────────────────
        if (
          process.env.NODE_ENV === "development" &&
          process.env.DEV_AUTO_LOGIN === "true"
        ) {
          await prisma.user.upsert({
            where: { id: DEV_USER.id },
            update: {
              email: DEV_USER.email,
              name: DEV_USER.name,
              role: DEV_USER.role,
            },
            create: DEV_USER,
          })
          return { ...DEV_USER, authProvider: "development" }
        }

        // ── Keycloak token auth (production) ────────────────
        const token = credentials?.keycloakToken as string | undefined
        if (!token) return null

        try {
          const claims = await verifyKeycloakToken(token)

          if (!claims.sub || !claims.email) {
            throw new Error("Keycloak token is missing a subject or email claim")
          }
          const normalizedEmail = claims.email.trim().toLowerCase()

          // Upsert user in database, linking by keycloakSubId or email
          let user = await prisma.user.findUnique({
            where: { keycloakSubId: claims.sub },
          })

          if (user) {
            // Keep the stored email in step with the member's Scale.gg account
            // (matched by Keycloak sub, never by email).
            const matchedUser = user
            const emailSync = await syncSsoEmail(matchedUser, claims, {
              getUserByEmail: (address) =>
                prisma.user.findFirst({
                  where: { email: { equals: address, mode: "insensitive" } },
                  select: { id: true },
                }),
              updateUserEmail: async (id, address) => {
                await prisma.user.update({ where: { id }, data: { email: address } })
              },
            })
            if (emailSync.status === "updated") {
              console.log(`[Auth] Updated stored email from Keycloak for user ${matchedUser.id}`)
              user = { ...matchedUser, email: emailSync.email }
            } else if (emailSync.status === "conflict") {
              console.warn("[Auth] Email sync skipped: new address already belongs to another user", {
                userId: matchedUser.id,
                conflictingUserId: emailSync.conflictingUserId,
              })
            } else if (emailSync.status === "failed") {
              console.error("[Auth] Email sync failed; keeping stored email", {
                userId: matchedUser.id,
                error: emailSync.error,
              })
            }
          }

          if (!user) {
            // Fallback: find by email for users migrated from dev-login
            user = await prisma.user.findUnique({
              where: { email: normalizedEmail },
            })
            if (user) {
              // Link existing user to their Keycloak identity
              console.log(
                `[Auth] Linking existing user ${user.id} (${user.email}) to Keycloak sub ${claims.sub}`
              )
              user = await prisma.user.update({
                where: { id: user.id },
                data: { keycloakSubId: claims.sub },
              })
            }
          }

          if (!user) {
            // Create new user from Keycloak claims
            const fullName = claims.name ||
              [claims.given_name, claims.family_name].filter(Boolean).join(" ") ||
              claims.preferred_username ||
              claims.email ||
              "Unknown"

            user = await prisma.user.create({
              data: {
                email: normalizedEmail,
                name: fullName,
                keycloakSubId: claims.sub,
                role: "user",
              },
            })
            console.log(`[Auth] Created new user ${user.id} for ${user.email}`)
          }

          return {
            id: user.id,
            email: user.email,
            name: user.name || "",
            role: resolveSessionRole(claims, user.role),
            // Focused Agents never use the optional decode-only development route.
            authProvider: process.env.NODE_ENV === "development" && process.env.KEYCLOAK_ALLOW_UNVERIFIED_DEV_TOKENS === "true"
              ? "unverified-development" : "keycloak",
            uiLocale: process.env.NODE_ENV === "development" && process.env.KEYCLOAK_ALLOW_UNVERIFIED_DEV_TOKENS === "true"
              ? undefined : await getAccountLanguage(token),
          }
        } catch (error) {
          console.error("[Auth] Keycloak token verification failed:", error)
          return null
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = (user as typeof DEV_USER).role
        token.authProvider = user.authProvider
        token.uiLocale = user.uiLocale
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.authProvider = token.authProvider as string | undefined
      }
      session.uiLocale = token.uiLocale
      return session
    },
  },
  pages: {
    signIn: "/login",
  },
  // Trust the host (Cloudflare terminates SSL in production)
  trustHost: true,
})

// Type augmentation for session
declare module "next-auth" {
  interface User {
    uiLocale?: AccountLanguage
    role?: string
    authProvider?: string
  }
  interface Session {
    uiLocale?: AccountLanguage
    authProvider?: string
    user: {
      id: string
      email: string
      name: string
      role: string
    }
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    uiLocale?: AccountLanguage
    id?: string
    role?: string
  }
}
