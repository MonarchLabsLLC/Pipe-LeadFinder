"use client"

import { SidebarTrigger } from "@/components/ui/sidebar"
import { Separator } from "@/components/ui/separator"
import { AgentButton } from "@/components/focused-agent/agent-panel"
import { AppBreadcrumb } from "@/components/layout/app-breadcrumb"
import { HeaderSearch } from "@/components/layout/header-search"
import { HeaderThemeToggle } from "@/components/layout/header-theme-toggle"
import { HeaderUserMenu } from "@/components/layout/header-user-menu"
import { ScalePlusAppLauncher } from "@/components/layout/scaleplus-app-launcher"
import { LeadSourcesButton } from "@/components/layout/lead-sources-button"
import { MobileCreditsChip } from "@/components/layout/sidebar-account"

/**
 * Lead Finder's app header. Same height, border, spacing and controls as
 * PipeLeads Suite's app header; Lead Finder adds its Agent button and has no
 * notification centre, so there is no bell.
 */
export function Topbar() {
  return (
    <>
      <ScalePlusAppLauncher />
      <header className="flex h-16 shrink-0 items-center gap-1 border-b bg-background px-3 sm:gap-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          {/* The ScalePlus launcher draws its "Apps" pill just right of this
              anchor and opens its menu down and to the right, so it sits at
              the left edge, where the menu has the whole page to open into.
              Same placement as PipeLeads Suite. The right margin is the
              pill's width: icons only on phones, "Agent Emily | Apps" from md. */}
          <div className="mr-28 flex shrink-0 items-center md:mr-[14.5rem]" data-scaleplus-launcher-anchor="app-shell">
            <SidebarTrigger className="-ml-1" />
          </div>
          {/* Without room beside the launcher pill, the page heading carries
              the context. */}
          <Separator orientation="vertical" className="mr-1 hidden h-4 sm:mr-2 sm:block md:hidden xl:block" />
          <div className="hidden min-w-0 sm:block md:hidden xl:block">
            <AppBreadcrumb />
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <LeadSourcesButton />
          {/* Phones only: the sidebar (and its account row) is a drawer there. */}
          <MobileCreditsChip />
          {/* Phones have no room for these two. The drawer has every page and
              the theme setting. */}
          <div className="hidden sm:block">
            <HeaderSearch />
          </div>

          <AgentButton />
          <div className="hidden sm:block md:hidden lg:block">
            <HeaderThemeToggle />
          </div>
          <HeaderUserMenu />
        </div>
      </header>
    </>
  )
}
