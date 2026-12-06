import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/layout/sidebar"
import { Topbar } from "@/components/layout/topbar"
import { SkipToContent } from "@/components/layout/skip-to-content"
import { ScaleWorkspaceBridge } from "@/components/providers/scale-workspace-bridge"
import { PluginFramePolicyGuard } from "@/components/plugins/policy-guard"

export default function DashboardLayout({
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
          className="min-h-0 min-w-0 flex-1 overflow-auto p-6 outline-none"
        >
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}
