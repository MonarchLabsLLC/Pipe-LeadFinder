"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowUp, Loader2, Paperclip } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  AGENT_ATTACHMENT_ACCEPT,
  AGENT_ATTACHMENT_MAX_LABEL,
  AGENT_ATTACHMENT_MAX_PER_MESSAGE,
} from "@/lib/agent-attachments"
import { cn } from "@/lib/utils"
import { PendingAttachmentChips, type AgentAttachmentsController } from "./agent-attachments"

/**
 * The message box. Enter sends, Shift+Enter adds a line, and it grows with
 * the text. "hero" is the big centred box on the welcome; "dock" sits under a
 * conversation. With `attachments`, the paperclip, drag-and-drop and paste
 * add files that are sent with the message.
 */
export function AgentComposer({
  value,
  onChange,
  onSubmit,
  placeholder,
  disabled,
  pending,
  variant = "dock",
  autoFocus,
  footer,
  label = "Message the Lead Finder agent",
  attachments,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  placeholder: string
  disabled?: boolean
  pending?: boolean
  variant?: "hero" | "dock"
  autoFocus?: boolean
  footer?: ReactNode
  label?: string
  attachments?: AgentAttachmentsController
}) {
  const regionalText = useFeatureCopy("agent");
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, variant === "hero" ? 220 : 160)}px`
  }, [value, variant])
  const fileInput = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const hero = variant === "hero"
  const files = attachments?.files ?? []
  const canSend =
    !disabled && !attachments?.preparing && (value.trim().length > 0 || files.length > 0)
  return (
    <div className="space-y-1.5">
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (canSend) onSubmit()
      }}
      onDragOver={(event) => {
        if (!attachments || disabled || !event.dataTransfer.types.includes("Files")) return
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
      }}
      onDrop={(event) => {
        if (!attachments || disabled || !event.dataTransfer.files.length) return
        event.preventDefault()
        setDragging(false)
        void attachments.add(Array.from(event.dataTransfer.files))
      }}
      className={cn(
        "group/composer relative rounded-2xl border bg-card shadow-sm transition-[border-color,box-shadow] focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10",
        hero && "rounded-3xl shadow-md",
        dragging && "border-primary ring-4 ring-primary/20"
      )}
    >
      {dragging ? (
        <p className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-background/90 text-sm font-medium text-primary">
          {regionalText("Drop files here to attach them")}
        </p>
      ) : null}
      {files.length ? (
        <div className={cn("px-3 pt-3", hero && "px-5 pt-4")}>
          <PendingAttachmentChips files={files} onRemove={attachments!.remove} />
        </div>
      ) : null}
      <label className="sr-only" htmlFor={hero ? "agent-hero-input" : "agent-dock-input"}>
        {label}
      </label>
      <textarea
        id={hero ? "agent-hero-input" : "agent-dock-input"}
        ref={ref}
        value={value}
        autoFocus={autoFocus}
        onChange={(event) => onChange(event.target.value)}
        onPaste={(event) => {
          const pasted = Array.from(event.clipboardData.files)
          if (!attachments || disabled || !pasted.length) return
          event.preventDefault()
          void attachments.add(pasted)
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            if (canSend) onSubmit()
          }
        }}
        rows={1}
        maxLength={8000}
        placeholder={placeholder}
        className={cn(
          "block w-full resize-none bg-transparent text-foreground outline-none placeholder:text-muted-foreground/80",
          hero ? "min-h-24 px-5 pt-5 pb-14 text-base sm:text-lg" : "min-h-12 px-4 pt-3 pb-12 text-sm"
        )}
      />
      <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          {attachments ? (
            <>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept={AGENT_ATTACHMENT_ACCEPT}
                className="hidden"
                tabIndex={-1}
                aria-hidden
                onChange={(event) => {
                  const picked = Array.from(event.target.files ?? [])
                  event.target.value = ""
                  void attachments.add(picked)
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled || files.length >= AGENT_ATTACHMENT_MAX_PER_MESSAGE}
                onClick={() => fileInput.current?.click()}
                aria-label={regionalText("Attach files")}
                title={`${regionalText("Attach pictures, PDFs or text files")} (${AGENT_ATTACHMENT_MAX_PER_MESSAGE} × ${AGENT_ATTACHMENT_MAX_LABEL})`}
                className={cn("shrink-0 rounded-full", hero ? "size-10" : "size-8")}
              >
                {attachments.preparing ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Paperclip className="size-4" />
                )}
              </Button>
            </>
          ) : null}
          <div className="min-w-0">{footer}</div>
        </div>
        <Button
          type="submit"
          size="icon"
          disabled={!canSend}
          aria-label={regionalText("Send message")}
          className={cn("shrink-0 rounded-full", hero ? "size-10" : "size-8")}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowUp className="size-4" />}
        </Button>
      </div>
    </form>
    {attachments?.problem ? (
      <p role="alert" className="px-1 text-xs text-destructive">
        {attachments.problem}
      </p>
    ) : null}
    </div>
  )
}
