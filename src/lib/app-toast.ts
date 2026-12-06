import { toast } from "sonner"
import { isMarketingLocale, type Messages } from "./localization/message"

type AppErrorToast =
  | "search"
  | "searchHistory"
  | "emailEnrichment"
  | "phoneEnrichment"
  | "bulkEnrichment"
  | "bulkAction"
  | "savePhone"
  | "applyLabel"
  | "removeLabel"
  | "agentSave"
  | "agentRun"
  | "agentAutoSave"
  | "agentWebhook"
  | "agentCreate"
  | "agentStatus"
  | "agentDelete"
  | "businessProfile"
  | "dataSource"
  | "pdfSource"
  | "deleteDataSource"
  | "leadScoring"
  | "exportCsv"
  | "listCreate"
  | "listRename"
  | "listStatus"
  | "listDelete"
  | "labelCreate"
  | "labelDelete"

interface ToastCopy {
  title: string
  description: string
}

const ERROR_COPY: Record<AppErrorToast, ToastCopy> = {
  search: {
    title: "Search could not be completed",
    description:
      "No leads were saved from this run. Check the search details and try again in a minute.",
  },
  searchHistory: {
    title: "Saved search action could not be completed",
    description: "The original search is unchanged. Refresh the history and try again.",
  },
  emailEnrichment: {
    title: "Email lookup needs another try",
    description:
      "We could not complete enrichment for this lead. Try again, or keep working and enrich it later.",
  },
  phoneEnrichment: {
    title: "Phone lookup needs another try",
    description:
      "We could not complete phone enrichment for this lead. Try again, or add the number manually if you have it.",
  },
  bulkEnrichment: {
    title: "Enrichment could not start",
    description:
      "The list was left unchanged. Try again shortly, or enrich individual leads from the table.",
  },
  bulkAction: {
    title: "Bulk action could not be completed",
    description:
      "The selected leads were left unchanged. Review the selection and try again.",
  },
  savePhone: {
    title: "Phone number was not saved",
    description:
      "The lead still has its previous phone value. Check the number and try saving again.",
  },
  applyLabel: {
    title: "Label was not applied",
    description:
      "The lead was not updated. Try applying the label again from the row menu.",
  },
  removeLabel: {
    title: "Label was not removed",
    description: "The lead still has this label. Try removing it again.",
  },
  agentSave: {
    title: "Agent was not saved",
    description:
      "Your changes are still on screen. Review the setup and try saving again.",
  },
  agentRun: {
    title: "Agent could not start",
    description:
      "The agent did not run. Check the agent setup, credits, and connected actions before retrying.",
  },
  agentAutoSave: {
    title: "Agent changes were not auto-saved",
    description: "Your changes are still on screen. Use Save before leaving this page.",
  },
  agentWebhook: {
    title: "Webhook was not added",
    description: "Enter a complete HTTP or HTTPS URL and try again.",
  },
  agentCreate: {
    title: "Agent was not created",
    description: "Review the agent name and try again.",
  },
  agentStatus: {
    title: "Agent status was not changed",
    description: "The agent kept its previous status. Try again.",
  },
  agentDelete: {
    title: "Agent was not deleted",
    description: "The agent is still available. Try deleting it again.",
  },
  businessProfile: {
    title: "Business profile was not updated",
    description:
      "Your AI context stayed the same. Review the fields and try saving again.",
  },
  dataSource: {
    title: "Data source was not added",
    description:
      "The knowledge base did not change. Check the source details and try again.",
  },
  pdfSource: {
    title: "PDF source was not added",
    description:
      "The file was not added to the knowledge base. Try a smaller PDF or upload it again.",
  },
  deleteDataSource: {
    title: "Data source was not deleted",
    description:
      "The knowledge base still includes this source. Try deleting it again.",
  },
  leadScoring: {
    title: "Lead scoring could not finish",
    description:
      "The list was not re-ranked. Check the AI provider setup and try scoring again.",
  },
  exportCsv: {
    title: "CSV export was not created",
    description:
      "The download did not start. Refresh the list and try exporting again.",
  },
  listCreate: {
    title: "List was not created",
    description: "Review the name and list type, then try again.",
  },
  listRename: {
    title: "List was not renamed",
    description: "The previous name is still in place. Try again.",
  },
  listStatus: {
    title: "List status was not changed",
    description: "The list stayed in its previous section. Try again.",
  },
  listDelete: {
    title: "List was not deleted",
    description: "The list and its leads are still available. Try again.",
  },
  labelCreate: {
    title: "Label was not created",
    description: "Review the label name and try again.",
  },
  labelDelete: {
    title: "Label was not deleted",
    description: "The label is still available. Try again.",
  },
}

const GENERIC_ERROR_MESSAGES = new Set([
  "Search failed",
  "Search failed. Please try again.",
  "Email enrichment failed",
  "Phone enrichment failed",
  "Bulk enrichment failed",
  "Data enrichment failed",
  "Failed to save phone",
  "Failed to apply label",
  "Lead scoring failed",
  "Export failed",
  "Failed to export CSV",
  "Failed to create template",
  "Failed to update template",
  "Failed to delete template",
])

function getErrorMessage(error?: unknown) {
  if (!error) return null
  if (error instanceof Error) return error.message
  if (typeof error === "string") return error
  return null
}

function isUsefulDetail(message: string) {
  const normalized = message.trim()
  if (!normalized || GENERIC_ERROR_MESSAGES.has(normalized)) return false
  return normalized.length <= 220
}

type Notice = string | { message: string; values: unknown[] }

function formatNotice(notice: Notice, messages: Messages, locale: string) {
  if (typeof notice === "string") return messages[notice] ?? notice
  const template = messages[notice.message] ?? notice.message
  return template.replace(/\{value(\d+)\}/g, (_, index) => {
    const value = notice.values[Number(index)]
    return typeof value === "number" ? value.toLocaleString(locale) : String(value ?? "")
  })
}

async function showNotice(kind: "success" | "info" | "error", title: Notice, description?: Notice, detail?: string) {
  const locale = typeof document === "undefined" ? "en" : document.documentElement.lang || "en"
  const base = locale.split("-")[0]
  let messages: Messages = {}
  if (isMarketingLocale(base)) {
    try { messages = (await import(`./localization/feature-catalogs/${base}/notifications.json`)).default }
    catch { /* The English notice remains available when offline. */ }
  }
  const content = description ? formatNotice(description, messages, locale) : undefined
  const suffix = detail && formatNotice({message: "Details: {value0}", values: [detail]}, messages, locale)
  toast[kind](formatNotice(title, messages, locale), {description: suffix ? [content, suffix].filter(Boolean).join(" ") : content})
}

export const appToast = {
  success(title: Notice, description?: Notice) { void showNotice("success", title, description) },
  info(title: Notice, description?: Notice) { void showNotice("info", title, description) },
  error(context: AppErrorToast, error?: unknown) {
    const copy = ERROR_COPY[context]
    const message = getErrorMessage(error)
    void showNotice("error", copy.title, copy.description, message && isUsefulDetail(message) ? message : undefined)
  },
}
