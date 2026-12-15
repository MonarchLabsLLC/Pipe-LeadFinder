import { randomUUID } from "node:crypto"
import { NextRequest } from "next/server"
import { streamText } from "ai"
import { z } from "zod"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { AiActionType } from "@/generated/prisma/enums"
import {
  getBusinessContext,
  getLeadContext,
  buildSystemPrompt,
  buildUserPrompt,
} from "@/services/ai-service"
import {
  describeAiError,
  getAiLanguageModel,
  getAiRuntimeConfig,
  resolveBilledModel,
} from "@/services/ai-runtime"
import { tokenMeter } from "@/services/ai-usage"
import type { TokenMeter } from "@/types/credits"
import { consumeTokenCredits } from "@/services/credits-service"
import { guardCredits } from "@/lib/credit-guard"

const ASSISTANT_AI_CONFIG = getAiRuntimeConfig("assistant")

const VALID_ACTION_TYPES: AiActionType[] = [
  "SIMILAR_PEOPLE",
  "DIRECT_MESSAGE",
  "SUMMARY",
  "SUBJECT_LINE",
  "INTRO",
  "CUSTOM",
  "LIBRARY",
]

const assistantRequestSchema = z
  .object({
    leadId: z.string().trim().min(1).max(200),
    actionType: z.enum(VALID_ACTION_TYPES as [AiActionType, ...AiActionType[]]),
    customPrompt: z.string().trim().min(1).max(20_000).optional(),
  })
  .superRefine((value, context) => {
    if (
      (value.actionType === "CUSTOM" || value.actionType === "LIBRARY") &&
      !value.customPrompt
    ) {
      context.addIssue({
        code: "custom",
        path: ["customPrompt"],
        message: "A prompt is required for this action",
      })
    }
  })

export async function POST(request: NextRequest) {
  // 1. Auth check
  const session = await auth()
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    })
  }

  // 2. Parse body
  let rawBody: unknown
  try {
    rawBody = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    })
  }

  const parsed = assistantRequestSchema.safeParse(rawBody)
  if (!parsed.success) {
    return new Response(
      JSON.stringify({
        error: "Invalid AI assistant request",
        details: parsed.error.flatten(),
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    )
  }
  const { leadId, actionType, customPrompt } = parsed.data

  const blocked = await guardCredits(session.user.id, session.user.email)
  if (blocked) return blocked

  // 3. Load contexts
  let leadContext: string
  let businessContext: string
  try {
    ;[leadContext, businessContext] = await Promise.all([
      getLeadContext(leadId, session.user.id),
      getBusinessContext(session.user.id),
    ])
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load context"
    return new Response(JSON.stringify({ error: message }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    })
  }

  // 4. Build prompts
  const systemPrompt = buildSystemPrompt(actionType, businessContext)
  const userPrompt = buildUserPrompt(actionType, leadContext, customPrompt)

  // 5. Stream with the configured AI provider (OpenRouter)
  let routedModel = ASSISTANT_AI_CONFIG.model
  let model: ReturnType<typeof getAiLanguageModel>
  try {
    model = getAiLanguageModel(ASSISTANT_AI_CONFIG, (id) => {
      // A disconnect must not start another paid request.
      request.signal.throwIfAborted()
      routedModel = id
    })
  } catch (error) {
    console.error("[AiAssistant] Provider unavailable:", describeAiError(error))
    return new Response(
      JSON.stringify({ error: "The AI assistant is unavailable right now. Please try again later." }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    )
  }

  // One key per provider call: onFinish and onError share it, so a call is
  // charged at most once.
  const userId = session.user.id
  const email = session.user.email
  const chargeKey = `PipeLeads:assistant:${randomUUID()}`
  let charged = false
  let streamedChars = 0
  let streamFailed = false
  const started = Promise.withResolvers<boolean>()

  const charge = async (
    billedModel: string,
    inputTokens: number,
    outputTokens: number,
    meter: TokenMeter,
    extra: Record<string, unknown> = {}
  ) => {
    if (charged || (inputTokens <= 0 && outputTokens <= 0)) return
    charged = true
    await consumeTokenCredits(
      userId,
      {
        ...meter,
        provider: ASSISTANT_AI_CONFIG.provider,
        model: billedModel,
        inputTokens,
        outputTokens,
        description: `Lead Finder AI assistant (${actionType})`,
        metadata: { feature: "assistant", actionType, leadId, ...extra },
        idempotencyKey: chargeKey,
      },
      email
    )
  }

  const result = streamText({
    model,
    maxRetries: 0,
    system: systemPrompt,
    prompt: userPrompt,
    maxOutputTokens: 1_500,
    onChunk: ({ chunk }) => {
      if (chunk.type === "text-delta" && chunk.text) {
        streamedChars += chunk.text.length
        started.resolve(true)
      }
    },
    onError: ({ error }) => {
      streamFailed = true
      console.error("[AiAssistant] Generation failed:", describeAiError(error))
    },
    onFinish: async ({ text, usage, response, providerMetadata }) => {
      // On a stream without model metadata the SDK inserts its original ID.
      const billedModel = resolveBilledModel(
        ASSISTANT_AI_CONFIG,
        response?.modelId && response.modelId !== ASSISTANT_AI_CONFIG.model ? response.modelId : routedModel
      )
      const settled = await Promise.allSettled([
        charge(billedModel, usage?.inputTokens ?? 0, usage?.outputTokens ?? 0, tokenMeter(usage, providerMetadata)),
        text && prisma.aiResult.create({
          data: {
            leadId,
            actionType,
            prompt: customPrompt || userPrompt,
            result: text,
            model: billedModel,
          },
        }),
      ])
      for (const operation of settled) {
        if (operation.status === "rejected") {
          console.error("Failed to finalize AI assistant operation", operation.reason)
        }
      }
    },
  })

  // Keep reading the provider stream server-side even if the browser
  // disconnects, so onFinish always runs and the usage is charged.
  void Promise.resolve(result.consumeStream({
    onError: (error) => {
      streamFailed = true
      console.error("[AiAssistant] Background stream read failed:", describeAiError(error))
    },
  })).then(async () => {
    started.resolve(false)
    // Prefer final provider usage even if an error event arrived first. Only
    // estimate a broken stream after all accounting events have been read.
    if (streamFailed && streamedChars > 0 && !charged) {
      await charge(
        routedModel,
        Math.ceil((systemPrompt.length + userPrompt.length) / 4),
        Math.ceil(streamedChars / 4),
        {},
        { estimatedUsage: true, reason: "stream_error" }
      )
    }
  }).catch((error) => {
    started.resolve(false)
    console.error("[AiAssistant] Failed to finalize stream:", describeAiError(error))
  })

  // Keep a pre-output routing failure out of the successful text response.
  if (!await started.promise) {
    return Response.json(
      { error: "The AI assistant is unavailable right now. Please try again later." },
      { status: 503 }
    )
  }
  return result.toTextStreamResponse()
}
