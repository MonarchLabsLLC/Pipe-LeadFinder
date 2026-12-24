"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { FileText, ImageIcon, X } from "lucide-react"
import { useFeatureCopy } from "@/lib/localization/account-provider"
import { cn } from "@/lib/utils"
import {
  AGENT_ATTACHMENT_ALLOWED_LABEL,
  AGENT_ATTACHMENT_MAX_BYTES,
  AGENT_ATTACHMENT_MAX_LABEL,
  AGENT_ATTACHMENT_MAX_PER_MESSAGE,
  AGENT_ATTACHMENT_MAX_TOTAL_BYTES,
  classifyAgentAttachment,
  formatAttachmentSize,
  type AgentAttachmentKind,
  type AgentAttachmentSummary,
} from "@/lib/agent-attachments"

/** A file in the message box, before the message is sent. */
export type PendingAttachment = {
  localId: string
  file: File
  kind: AgentAttachmentKind
  previewUrl?: string
}

/** Photos above this size are shrunk first, so more files fit in one message. */
const SHRINK_ABOVE_BYTES = 1024 * 1024

/** Shrink a large photo (longest side 2048 px or less, JPEG). Null when it can't. */
async function shrinkImage(file: File, limit: number): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file)
    for (const side of [2048, 1600, 1200, 900]) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      const context = canvas.getContext("2d")
      if (!context) return null
      context.fillStyle = "#fff"
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85))
      if (blob && blob.size <= limit) {
        const name = file.name.replace(/\.[^.]+$/, "") || "picture"
        return new File([blob], `${name}.jpg`, { type: "image/jpeg" })
      }
    }
  } catch {}
  return null
}

/**
 * Files waiting to be sent with the next message: add (paperclip, drop,
 * paste), remove, and clear after sending. Problems come back as plain words.
 */
export function useAgentAttachments() {
  const [files, setFiles] = useState<PendingAttachment[]>([])
  const [problem, setProblem] = useState("")
  const [preparing, setPreparing] = useState(false)
  const filesRef = useRef(files)
  useEffect(() => {
    filesRef.current = files
  }, [files])
  useEffect(
    () => () => {
      for (const f of filesRef.current) if (f.previewUrl) URL.revokeObjectURL(f.previewUrl)
    },
    []
  )

  const add = useCallback(async (incoming: File[]) => {
    if (!incoming.length) return
    setProblem("")
    const room = AGENT_ATTACHMENT_MAX_PER_MESSAGE - filesRef.current.length
    if (room <= 0) {
      setProblem(`You can attach up to ${AGENT_ATTACHMENT_MAX_PER_MESSAGE} files to one message.`)
      return
    }
    if (incoming.length > room)
      setProblem(
        `You can attach up to ${AGENT_ATTACHMENT_MAX_PER_MESSAGE} files to one message. Only the first ${room === 1 ? "file was" : `${room} files were`} added.`
      )
    setPreparing(true)
    try {
      for (const original of incoming.slice(0, room)) {
        const type = classifyAgentAttachment(original.name, original.type)
        if (!type) {
          setProblem(`"${original.name}" can't be attached. You can attach ${AGENT_ATTACHMENT_ALLOWED_LABEL}.`)
          continue
        }
        if (!original.size) {
          setProblem(`"${original.name}" is empty. Choose a different file.`)
          continue
        }
        let file = original
        const used = filesRef.current.reduce((sum, f) => sum + f.file.size, 0)
        const left = Math.min(AGENT_ATTACHMENT_MAX_BYTES, AGENT_ATTACHMENT_MAX_TOTAL_BYTES - used)
        if (type.kind === "image" && (file.size > SHRINK_ABOVE_BYTES || file.size > left)) {
          const smaller = await shrinkImage(file, Math.max(0, left))
          if (smaller && smaller.size < file.size) file = smaller
        }
        if (file.size > AGENT_ATTACHMENT_MAX_BYTES) {
          setProblem(`"${original.name}" is too big. The limit is ${AGENT_ATTACHMENT_MAX_LABEL}.`)
          continue
        }
        if (file.size > left) {
          setProblem(
            `"${original.name}" doesn't fit. All files in one message can add up to ${AGENT_ATTACHMENT_MAX_LABEL}.`
          )
          continue
        }
        const entry: PendingAttachment = {
          localId: crypto.randomUUID(),
          file,
          kind: type.kind,
          previewUrl: type.kind === "image" ? URL.createObjectURL(file) : undefined,
        }
        filesRef.current = [...filesRef.current, entry]
        setFiles(filesRef.current)
      }
    } finally {
      setPreparing(false)
    }
  }, [])

  const remove = useCallback((localId: string) => {
    const target = filesRef.current.find((f) => f.localId === localId)
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
    filesRef.current = filesRef.current.filter((f) => f.localId !== localId)
    setFiles(filesRef.current)
    setProblem("")
  }, [])

  /** After a send: forget the files (they now belong to the message). */
  const clear = useCallback(() => {
    for (const f of filesRef.current) if (f.previewUrl) URL.revokeObjectURL(f.previewUrl)
    filesRef.current = []
    setFiles([])
    setProblem("")
  }, [])

  return { files, problem, preparing, add, remove, clear }
}

export type AgentAttachmentsController = ReturnType<typeof useAgentAttachments>

function Thumb({ kind, src }: { kind: AgentAttachmentKind; src?: string }) {
  if (kind === "image" && src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className="size-9 shrink-0 rounded-md border object-cover" />
  const Icon = kind === "image" ? ImageIcon : FileText
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-md border bg-muted">
      <Icon aria-hidden className="size-4 text-muted-foreground" />
    </span>
  )
}

/** Chips for files waiting in the message box, each with an X to remove it. */
export function PendingAttachmentChips({
  files,
  onRemove,
}: {
  files: PendingAttachment[]
  onRemove: (localId: string) => void
}) {
  const regionalText = useFeatureCopy("agent")
  if (!files.length) return null
  return (
    <ul aria-label={regionalText("Attached files")} className="flex flex-wrap gap-2">
      {files.map((f) => (
        <li
          key={f.localId}
          className="flex max-w-full min-w-0 items-center gap-2 rounded-lg border bg-background py-1 pr-1 pl-1 text-xs"
        >
          <Thumb kind={f.kind} src={f.previewUrl} />
          <span className="max-w-[11rem] min-w-0">
            <span className="block truncate font-medium" title={f.file.name}>
              {f.file.name}
            </span>
            <span className="block text-muted-foreground">{formatAttachmentSize(f.file.size)}</span>
          </span>
          <button
            type="button"
            onClick={() => onRemove(f.localId)}
            aria-label={`${regionalText("Remove")} ${f.file.name}`}
            className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X aria-hidden className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Files shown on a sent message (names and sizes; the files are not kept). */
export function SentAttachments({
  files,
  className,
}: {
  files: AgentAttachmentSummary[]
  className?: string
}) {
  const regionalText = useFeatureCopy("agent")
  if (!files.length) return null
  return (
    <ul aria-label={regionalText("Files sent with this message")} className={cn("flex flex-wrap gap-2", className)}>
      {files.map((f, i) => (
        <li
          key={`${f.fileName}:${i}`}
          className="flex max-w-full min-w-0 items-center gap-2 rounded-lg border bg-background py-1 pr-3 pl-1 text-xs text-foreground"
        >
          <Thumb kind={f.kind} />
          <span className="max-w-[12rem] min-w-0">
            <span className="block truncate font-medium" title={f.fileName}>
              {f.fileName}
            </span>
            <span className="block text-muted-foreground">{formatAttachmentSize(f.sizeBytes)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
