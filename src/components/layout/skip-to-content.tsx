"use client"

import { useShellCopy } from "@/lib/localization/account-provider"

export function SkipToContent() {
  const t = useShellCopy()
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:ring-2 focus:ring-ring focus:outline-none"
    >
      {t("Skip to content")}
    </a>
  )
}
