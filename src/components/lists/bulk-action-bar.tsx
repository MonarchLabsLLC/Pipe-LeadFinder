"use client"

import { useFeatureCopy } from "@/lib/localization/account-provider";
import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import type { SearchType } from "@/generated/prisma/enums"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useLabels } from "@/hooks/useLabels"
import { useLists } from "@/hooks/useLists"
import { useBulkAction, type BulkAction } from "@/hooks/useBulkActions"
import { appToast } from "@/lib/app-toast"
import { HandoffButtons } from "@/components/handoff/handoff-buttons"
import { Copy, FileDown, Mail, MapPinCheck, Phone, Send, Tags, Trash2, WandSparkles } from "lucide-react"

interface IntegrationOption {
  id: string
  name: string
}

export function BulkActionBar({
  listId,
  listType,
  entryIds,
  leadIds = [],
  onClear,
  onJobQueued,
}: {
  listId: string
  listType: SearchType
  entryIds: string[]
  /** Lead ids of the selection, for Add to PipeLeads / MailBaser. */
  leadIds?: string[]
  onClear: () => void
  onJobQueued: (jobId: string) => void
}) {
  const regionalText = useFeatureCopy("lists");
  const [labelId, setLabelId] = useState("")
  const [targetListId, setTargetListId] = useState("")
  const [integrationId, setIntegrationId] = useState("")
  const { data: labels = [] } = useLabels()
  const { data: lists = [] } = useLists(listType)
  const bulk = useBulkAction()
  const integrations = useQuery({
    queryKey: ["integrations"],
    queryFn: async (): Promise<IntegrationOption[]> => {
      const response = await fetch("/api/integrations")
      if (!response.ok) throw new Error("Integrations could not be loaded")
      return response.json()
    },
  })

  async function run(action: BulkAction, options?: { labelId?: string; targetListId?: string }) {
    try {
      const result = await bulk.mutateAsync({ listId, entryIds, action, options })
      if (result.jobId) {
        onJobQueued(result.jobId)
        appToast.success("Bulk operation queued", {message: "{value0} selected leads will be processed.", values: [entryIds.length]})
      } else {
        appToast.success("Bulk action complete", {message: "{value0} selected leads were updated.", values: [entryIds.length]})
        onClear()
      }
    } catch (error) {
      appToast.error("bulkAction", error)
    }
  }

  async function sendToIntegration() {
    if (!integrationId) return
    try {
      const response = await fetch(`/api/integrations/${integrationId}/deliver`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ listId, entryIds }),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || "Delivery could not be queued")
      onJobQueued(result.jobId)
      appToast.success("Delivery queued", {message: "{value0} selected leads will be sent securely.", values: [entryIds.length]})
    } catch (error) {
      appToast.error("bulkAction", error)
    }
  }

  async function exportScaleMail() {
    try {
      const response = await fetch(`/api/lists/${listId}/export`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryIds }),
      })
      if (!response.ok) throw new Error(await response.text())
      const url = URL.createObjectURL(await response.blob())
      const anchor = document.createElement("a")
      anchor.href = url
      anchor.download = "scalemail-contacts.csv"
      anchor.click()
      URL.revokeObjectURL(url)
      appToast.success("ScaleMail CSV ready", {message: "{value0} selected leads were exported.", values: [entryIds.length]})
    } catch (error) {
      appToast.error("exportCsv", error)
    }
  }

  return (
    <div
      role="toolbar"
      aria-label={regionalText("Bulk actions")}
      className="flex flex-wrap items-center gap-2 rounded-md border border-primary/20 bg-primary/5 p-2"
    >
      <span className="mr-1 px-1 text-sm font-medium tabular-nums">{entryIds.length}{" "}{regionalText("selected")}</span>
      <Button size="sm" variant="outline" disabled={bulk.isPending} onClick={() => run("ENRICH_EMAIL")}>
        <Mail className="size-3.5" />{" "}{regionalText("Email")}</Button>
      <Button size="sm" variant="outline" disabled={bulk.isPending} onClick={() => run("ENRICH_PHONE")}>
        <Phone className="size-3.5" />{" "}{regionalText("Phone")}</Button>
      <Button size="sm" variant="outline" disabled={bulk.isPending} onClick={() => run("SCORE")}>
        <WandSparkles className="size-3.5" />{" "}{regionalText("Score")}</Button>

      <Select value={labelId} onValueChange={setLabelId}>
        <SelectTrigger size="sm" className="w-40 bg-background"><SelectValue placeholder={regionalText("Choose label")} /></SelectTrigger>
        <SelectContent>
          {labels.map((label) => <SelectItem key={label.id} value={label.id}>{label.name}</SelectItem>)}
        </SelectContent>
      </Select>
      <Button size="sm" variant="outline" disabled={!labelId || bulk.isPending} onClick={() => run("APPLY_LABEL", { labelId })}>
        <Tags className="size-3.5" />{" "}{regionalText("Apply")}</Button>

      <Select value={targetListId} onValueChange={setTargetListId}>
        <SelectTrigger size="sm" className="w-44 bg-background"><SelectValue placeholder={regionalText("Destination list")} /></SelectTrigger>
        <SelectContent>
          {lists.filter((list) => list.id !== listId).map((list) => (
            <SelectItem key={list.id} value={list.id}>{list.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button size="sm" variant="outline" disabled={!targetListId || bulk.isPending} onClick={() => run("COPY", { targetListId })}>
        <Copy className="size-3.5" />{" "}{regionalText("Copy")}</Button>
      <Button size="sm" variant="outline" disabled={!targetListId || bulk.isPending} onClick={() => run("MOVE", { targetListId })}>
        <MapPinCheck className="size-3.5" />{" "}{regionalText("Move")}</Button>
      <Button size="sm" variant="destructive" disabled={bulk.isPending} onClick={() => run("REMOVE")}>
        <Trash2 className="size-3.5" />{" "}{regionalText("Remove")}</Button>
      <Button size="sm" variant="outline" disabled={bulk.isPending} onClick={exportScaleMail}>
        <FileDown className="size-3.5" />{" "}{regionalText("ScaleMail CSV")}</Button>
      {(integrations.data?.length ?? 0) > 0 && (
        <>
          <Select value={integrationId} onValueChange={setIntegrationId}>
            <SelectTrigger size="sm" className="w-44 bg-background"><SelectValue placeholder={regionalText("Webhook")} /></SelectTrigger>
            <SelectContent>
              {integrations.data?.map((integration) => (
                <SelectItem key={integration.id} value={integration.id}>{integration.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" disabled={!integrationId || bulk.isPending} onClick={sendToIntegration}>
            <Send className="size-3.5" />{" "}{regionalText("Send")}</Button>
        </>
      )}
      {leadIds.length > 0 && <HandoffButtons leadIds={leadIds} size="sm" />}
      <Button className="ml-auto" size="sm" variant="ghost" onClick={onClear}>{regionalText("Clear")}</Button>
    </div>
  )
}
