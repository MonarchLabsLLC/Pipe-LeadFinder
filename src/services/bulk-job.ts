import { randomUUID } from "node:crypto"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { createAndEnqueueJob, updateJobProgress } from "@/lib/jobs/service"
import { enrichEmailWithSource, enrichPhoneWithSource } from "@/services/enrich-service"
import { chargeEnrichment } from "@/services/enrichment-billing"
import { scoreLeadsForList } from "@/services/lead-scoring-service"
import {
  requireApprovedJob,
  chargeApprovedJob,
} from "@/server/focused-agent/job-guard"
import {
  consumeTokenCredits,
  ensureCreditsAvailable,
} from "@/services/credits-service"
import type { TokenMeter } from "@/types/credits"
import { getAiRuntimeConfig } from "@/services/ai-runtime"

const payloadSchema = z.object({
  userId: z.string().min(1),
  userEmail: z.string().email().nullable().optional(),
  listId: z.string().min(1),
  entryIds: z.array(z.string().min(1)).min(1).max(1_000),
  action: z.enum(["ENRICH_EMAIL", "ENRICH_PHONE", "SCORE"]),
  focusedAgentApprovalId: z.string().uuid().optional(),
})

type BackgroundBulkAction = z.infer<typeof payloadSchema>["action"]

const KIND_BY_ACTION = {
  ENRICH_EMAIL: "BULK_ENRICH_EMAIL",
  ENRICH_PHONE: "BULK_ENRICH_PHONE",
  SCORE: "BULK_SCORE",
} as const

export async function enqueueBulkJob(input: {
  userId: string
  userEmail?: string | null
  listId: string
  entryIds: string[]
  action: BackgroundBulkAction
  idempotencyKey?: string | null
  focusedAgentApprovalId?: string
}) {
  const entries = await prisma.leadListEntry.findMany({
    where: {
      id: { in: input.entryIds },
      listId: input.listId,
      list: { userId: input.userId },
      lead: { userId: input.userId },
    },
    select: { id: true, leadId: true },
  })
  if (entries.length !== new Set(input.entryIds).size) {
    throw new Error("One or more selected leads are invalid")
  }

  const job = await createAndEnqueueJob({
    userId: input.userId,
    kind: KIND_BY_ACTION[input.action],
    idempotencyKey: input.idempotencyKey || undefined,
    listId: input.listId,
    ...(input.focusedAgentApprovalId ? { retryLimit: 0 } : {}),
    payload: {
      userId: input.userId,
      userEmail: input.userEmail ?? null,
      listId: input.listId,
      entryIds: entries.map((entry) => entry.id),
      action: input.action,
      ...(input.focusedAgentApprovalId
        ? { focusedAgentApprovalId: input.focusedAgentApprovalId }
        : {}),
    },
  })

  await prisma.jobItem.createMany({
    data: entries.map((entry) => ({
      jobRunId: job.id,
      subjectType: "LEAD",
      subjectId: entry.leadId,
      action: input.action,
    })),
    skipDuplicates: true,
  })
  return job
}

export async function processBulkJob(jobRunId: string) {
  const jobRun = await prisma.jobRun.findUnique({ where: { id: jobRunId } })
  if (!jobRun) throw new Error("Bulk job not found")
  const payload = payloadSchema.parse(jobRun.payload)
  const approval = payload.focusedAgentApprovalId
    ? await requireApprovedJob(jobRunId)
    : null
  const entries = await prisma.leadListEntry.findMany({
    where: {
      id: { in: payload.entryIds },
      listId: payload.listId,
      list: { userId: payload.userId },
      lead: { userId: payload.userId },
    },
    include: { lead: true },
  })
  // A fast worker may start before enqueueBulkJob has inserted its item rows.
  await prisma.jobItem.createMany({
    data: entries.map((entry) => ({
      jobRunId,
      subjectType: "LEAD",
      subjectId: entry.leadId,
      action: payload.action,
    })),
    skipDuplicates: true,
  })
  await updateJobProgress(jobRunId, {
    stage:
      payload.action === "SCORE"
        ? "Scoring selected leads"
        : "Enriching selected leads",
    current: 0,
    total: entries.length,
    status: "RUNNING",
  })

  if (payload.action === "SCORE") {
    let scoredCount = 0
    for (let index = 0; index < entries.length; index += 25) {
      if (approval) await requireApprovedJob(jobRunId, false)
      const batch = entries.slice(index, index + 25).map((entry) => entry.lead)
      const result = await scoreLeadsForList({
        userId: payload.userId,
        email: payload.userEmail,
        listId: payload.listId,
        leads: batch,
        idempotencyKey: `${jobRunId}:score:${index}`,
        ...(approval
          ? {
              requireBillingSuccess: true,
              beforePersist: async () => {
                await requireApprovedJob(jobRunId, false)
              },
              onGenerated: async (r: {
                meter: TokenMeter
                text: string
                model: string
                inputTokens: number | undefined
                outputTokens: number | undefined
              }) => {
                await prisma.jobRun.update({
                  where: { id: jobRunId },
                  data: {
                    result: {
                      stage: "scoring_checkpoint",
                      batch: index,
                      text: r.text,
                      model: r.model,
                      ...r.meter,
                      inputTokens: r.inputTokens ?? null,
                      outputTokens: r.outputTokens ?? null,
                    },
                  },
                })
                if (
                  typeof r.inputTokens !== "number" ||
                  typeof r.outputTokens !== "number" ||
                  r.inputTokens + r.outputTokens <= 0
                )
                  throw new Error("Scoring token usage requires review")
                const config = getAiRuntimeConfig("scoring")
                const billed = await consumeTokenCredits(
                  payload.userId,
                  {
                    provider: config.provider,
                    ...r.meter,
                    model: r.model,
                    description: `Lead Finder AI lead scoring (${batch.length} leads)`,
                    metadata: { feature: "scoring", jobRunId, batch: index },
                    inputTokens: r.inputTokens,
                    outputTokens: r.outputTokens,
                    // A fresh key per provider call: a retried job calls the
                    // model again and that call must be billed too.
                    idempotencyKey: `${jobRunId}:score:${index}:${randomUUID()}`,
                  },
                  payload.userEmail
                )
                if (!billed?.success)
                  throw new Error("Scoring token billing requires review")
              },
            }
          : {}),
      })
      scoredCount += result.scoredCount
      await updateJobProgress(jobRunId, {
        current: Math.min(index + batch.length, entries.length),
        total: entries.length,
      })
    }
    return { attempted: entries.length, scoredCount }
  }

  if (!approval) {
    // Pre-check before paying for lookups: refuse only a negative balance,
    // fail closed when it cannot be read. (Approved Agent jobs are checked in
    // requireApprovedJob.)
    const check = await ensureCreditsAvailable(payload.userId, payload.userEmail)
    if (!check.ok) throw new Error(check.message || "Credit check failed")
  }

  let enriched = 0
  let failed = 0
  for (let index = 0; index < entries.length; index += 3) {
    const batch = entries.slice(index, index + 3)
    const outcomes = await Promise.allSettled(
      batch.map(async (entry) => {
        const item = await prisma.jobItem.findFirst({
          where: { jobRunId, subjectId: entry.leadId, action: payload.action },
        })
        if (item?.status === "COMPLETED") return false
        // Remember, on the first attempt, whether the lead already had the
        // data: those leads get no lookup and must not be charged, while a
        // retry of a lookup that already saved its result still is.
        const priorResult = (item?.result ?? null) as { hadDataBefore?: boolean } | null
        const hadDataBefore =
          typeof priorResult?.hadDataBefore === "boolean"
            ? priorResult.hadDataBefore
            : payload.action === "ENRICH_EMAIL"
              ? Boolean(
                  entry.lead.email &&
                    (entry.lead.emailStatus === "FOUND" ||
                      entry.lead.emailStatus === "POTENTIAL")
                )
              : Boolean(entry.lead.phone && entry.lead.phoneStatus === "FOUND")
        await prisma.jobItem.updateMany({
          where: { jobRunId, subjectId: entry.leadId, action: payload.action },
          data: { status: "RUNNING", errorMessage: null, result: { hadDataBefore } },
        })
        try {
          if (approval) await requireApprovedJob(jobRunId, false)
          const version = approval
            ? (
                approval.versions.leads as { id: string; version: string }[]
              ).find((v) => v.id === entry.leadId)?.version
            : undefined
          if (approval && !version)
            throw new Error(
              "The selected lead was not in the approved snapshot"
            )
          const guard = approval
            ? {
                userId: payload.userId,
                version: version!,
                beforePersist: async () => {
                  await requireApprovedJob(jobRunId, false)
                },
              }
            : undefined
          const outcome =
            payload.action === "ENRICH_EMAIL"
              ? await enrichEmailWithSource(entry.leadId, guard)
              : await enrichPhoneWithSource(entry.leadId, guard)
          const updated = outcome.lead
          const found =
            payload.action === "ENRICH_EMAIL"
              ? updated.emailStatus === "FOUND" ||
                updated.emailStatus === "POTENTIAL"
              : updated.phoneStatus === "FOUND"
          if (found && !hadDataBefore && !item?.billedAt) {
            if (approval)
              await chargeApprovedJob(
                approval,
                1,
                `focused-agent:${approval.proposalId}:${entry.leadId}`
              )
            else
              await chargeEnrichment(
                payload.userId,
                payload.action === "ENRICH_EMAIL" ? "email" : "phone",
                outcome,
                { listId: payload.listId, leadId: entry.leadId, jobRunId },
                payload.userEmail
              )
          }
          await prisma.jobItem.updateMany({
            where: {
              jobRunId,
              subjectId: entry.leadId,
              action: payload.action,
            },
            data: {
              status: "COMPLETED",
              billedAt: found && !hadDataBefore ? new Date() : undefined,
              result: { found, hadDataBefore },
            },
          })
          return found
        } catch (error) {
          await prisma.jobItem.updateMany({
            where: {
              jobRunId,
              subjectId: entry.leadId,
              action: payload.action,
            },
            data: {
              status: "FAILED",
              errorMessage:
                error instanceof Error ? error.message : "Enrichment failed",
            },
          })
          throw error
        }
      })
    )
    enriched += outcomes.filter(
      (outcome) => outcome.status === "fulfilled" && outcome.value
    ).length
    failed += outcomes.filter((outcome) => outcome.status === "rejected").length
    await updateJobProgress(jobRunId, {
      current: Math.min(index + batch.length, entries.length),
      total: entries.length,
    })
  }

  return { attempted: entries.length, enriched, failed }
}
