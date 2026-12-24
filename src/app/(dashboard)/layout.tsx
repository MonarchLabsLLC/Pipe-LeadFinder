import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/layout/sidebar"
import { Topbar } from "@/components/layout/topbar"
import { SkipToContent } from "@/components/layout/skip-to-content"
import { ScaleWorkspaceBridge } from "@/components/providers/scale-workspace-bridge"
import { PluginFramePolicyGuard } from "@/components/plugins/policy-guard"
import type { Metadata } from "next"
import { Document } from "@/components/layout/document"
import { SessionProvider } from "@/components/providers/session-provider"
import { QueryProvider } from "@/components/providers/query-provider"
import { ThemeProvider } from "@/components/providers/theme-provider"
import { CreditsProvider } from "@/contexts/credits-context"
import { Toaster } from "@/components/ui/sonner"

function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      {/* Inert unless NEXT_PUBLIC_SCALE_TEAM_WORKSPACES_ENABLED=true */}
      <ScaleWorkspaceBridge />
      {/* Leaving a plugin's frame page is a full page load (its frame policy stays behind). */}
      <PluginFramePolicyGuard />
      {/* The first tab stop on every page: past the sidebar and the header,
          straight to the screen's own content. */}
      <SkipToContent />
      <AppSidebar />
      {/* Same shell as PipeLeads Suite: the inset stays viewport-sized and the
          page scrolls inside <main>. The credit balance lives in the sidebar's
          account row. */}
      <SidebarInset className="h-svh min-w-0 overflow-hidden">
        <Topbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="min-h-0 min-w-0 flex-1 overflow-auto p-3 outline-none sm:p-4 md:p-6"
        >
          <div className="mx-auto w-full max-w-[1600px] has-data-[plugin-frame]:contents">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}


export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "PipeLeads - LeadFinder AI",
  description: "AI-Powered Lead Intelligence Platform",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const useDevAuth =
    process.env.NODE_ENV === "development" &&
    process.env.DEV_AUTO_LOGIN === "true"

  return (
    <Document>
        {/* Same theme wiring as PipeLeads Suite, so light/dark behaves the
            same in every PipeLeads app. */}
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <SessionProvider useDevAuth={useDevAuth}>
              <CreditsProvider><DashboardLayout>{children}</DashboardLayout></CreditsProvider>
            </SessionProvider>
          </QueryProvider>
          <Toaster />
        </ThemeProvider>
    </Document>
  )
}
