// Files a member attaches to one Agent chat message (the same rules as the
// WebinarBaser Agent). Shared by the panel and the server, so it must stay
// free of server-only imports.

/** Largest single file the Agent accepts. */
export const AGENT_ATTACHMENT_MAX_BYTES = 4 * 1024 * 1024
export const AGENT_ATTACHMENT_MAX_LABEL = "4 MB"
/**
 * Files travel with the message in one request, so all files of one message
 * together must also fit in 4 MB. The panel shrinks large photos first.
 */
export const AGENT_ATTACHMENT_MAX_TOTAL_BYTES = 4 * 1024 * 1024
export const AGENT_ATTACHMENT_MAX_PER_MESSAGE = 5
/** Extracted text beyond this is cut so one file cannot fill the model's context. */
export const AGENT_ATTACHMENT_MAX_TEXT_CHARS = 60_000

export type AgentAttachmentKind = "image" | "document"
export type AgentAttachmentFormat = "image" | "pdf" | "text"

export type AgentAttachmentType = {
  mimeType: string
  extensions: string[]
  kind: AgentAttachmentKind
  format: AgentAttachmentFormat
}

export const AGENT_ATTACHMENT_TYPES: AgentAttachmentType[] = [
  { mimeType: "image/png", extensions: ["png"], kind: "image", format: "image" },
  { mimeType: "image/jpeg", extensions: ["jpg", "jpeg"], kind: "image", format: "image" },
  { mimeType: "image/webp", extensions: ["webp"], kind: "image", format: "image" },
  { mimeType: "image/gif", extensions: ["gif"], kind: "image", format: "image" },
  { mimeType: "application/pdf", extensions: ["pdf"], kind: "document", format: "pdf" },
  { mimeType: "text/plain", extensions: ["txt"], kind: "document", format: "text" },
  { mimeType: "text/markdown", extensions: ["md", "markdown"], kind: "document", format: "text" },
  { mimeType: "text/csv", extensions: ["csv"], kind: "document", format: "text" },
  { mimeType: "application/json", extensions: ["json"], kind: "document", format: "text" },
  { mimeType: "text/html", extensions: ["html", "htm"], kind: "document", format: "text" },
]

/** Value for an <input type="file" accept> attribute. */
export const AGENT_ATTACHMENT_ACCEPT = AGENT_ATTACHMENT_TYPES.flatMap((t) => [
  t.mimeType,
  ...t.extensions.map((ext) => `.${ext}`),
]).join(",")

export const AGENT_ATTACHMENT_ALLOWED_LABEL =
  "pictures (PNG, JPG, WEBP, GIF), PDF, or text files (TXT, Markdown, CSV, JSON, HTML)"

function extensionOf(fileName: string) {
  const dot = fileName.lastIndexOf(".")
  return dot >= 0 ? fileName.slice(dot + 1).toLowerCase() : ""
}

/**
 * Resolve a file to an allowed type by its extension. Browsers report
 * Markdown, CSV and JSON with inconsistent MIME types, so the extension decides
 * and a conflicting, specific MIME type is rejected. Null when not allowed.
 */
export function classifyAgentAttachment(
  fileName: string,
  mimeType?: string | null,
): AgentAttachmentType | null {
  const type = AGENT_ATTACHMENT_TYPES.find((t) => t.extensions.includes(extensionOf(fileName)))
  if (!type) return null
  const reported = (mimeType || "").toLowerCase().split(";")[0].trim()
  const generic =
    !reported ||
    reported === "application/octet-stream" ||
    reported === "application/vnd.ms-excel" ||
    (type.kind === "document" && type.format === "text" && reported.startsWith("text/"))
  if (generic) return type
  if (reported === type.mimeType) return type
  if (type.mimeType === "image/jpeg" && reported === "image/jpg") return type
  return null
}

/** What the panel shows for one file sent with a message. */
export type AgentAttachmentSummary = {
  fileName: string
  mimeType: string
  sizeBytes: number
  kind: AgentAttachmentKind
}

export function formatAttachmentSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Text sent when a member attaches files without typing anything. */
export function defaultAttachmentMessage(count: number) {
  return count === 1 ? "Please look at the attached file." : "Please look at the attached files."
}
