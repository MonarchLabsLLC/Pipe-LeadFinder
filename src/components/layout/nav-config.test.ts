import { describe, expect, it } from "vitest"
import {
  BarChart3,
  CalendarDays,
  FileSignature,
  FolderKanban,
  Receipt,
  Search,
  Send,
} from "lucide-react"
import { LEAD_FINDER_HOME, appItems } from "./nav-config"

describe("Client Services Suite appItems", () => {
  it("lists all seven suite apps in the exact required order", () => {
    expect(appItems).toEqual([
      {
        key: "leadfinder",
        title: "Lead Finder",
        url: LEAD_FINDER_HOME,
        icon: Search,
        current: true,
      },
      {
        key: "outreach",
        title: "Outreach Agent",
        url: "https://outreach.pipeleads.ai/today",
        icon: Send,
        current: false,
      },
      {
        key: "calendarbug",
        title: "CalendarBug",
        url: "https://app.scaleplus.gg/app/calendarbug/launch",
        icon: CalendarDays,
        current: false,
      },
      {
        key: "pipeleads",
        title: "PipeLeads CRM",
        url: "https://go.pipeleads.ai/crm/pipeline",
        icon: BarChart3,
        current: false,
      },
      {
        key: "invoicer",
        title: "Invoicer",
        url: "https://app.scaleplus.gg/app/invoicer/launch",
        icon: Receipt,
        current: false,
      },
      {
        key: "docsigner",
        title: "DocSigner",
        url: "https://app.scaleplus.gg/app/docsigner/launch",
        icon: FileSignature,
        current: false,
      },
      {
        key: "projectbaser",
        title: "ProjectBaser",
        url: "https://go.pipeleads.ai/pm/boards",
        icon: FolderKanban,
        current: false,
      },
    ])
  })
})
