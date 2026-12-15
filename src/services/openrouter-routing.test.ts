import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { generateText, Output, tool } from "ai"
import { z } from "zod"
import { getAgentVisionConfig, getAiLanguageModel, getAiRuntimeConfig, resolveBilledModel } from "./ai-runtime"
import { BACKUP, PRIMARY } from "./openrouter-routing"
import { tokenMeter } from "./ai-usage"

const primary = ["relace/fp4", "wafer/us", "morph/fp8", "cohere/fp8", "particle-ai/us"]
const backup = ["relace/fp4", "wafer/mxfp4", "cohere/fp8"]
let now = Date.now()

function endpoint(model: string, tag: string) {
  const build = model === PRIMARY ? "20261214" : "20260910"
  return {
    model_id: model, tag, name: `Host | deepseek/deepseek-v4.1-flash-${build}`,
    status: 0, uptime_last_5m: 100, uptime_last_30m: 100, uptime_last_1d: 100,
    pricing: { prompt: "0.00000003", completion: "0.0000001", input_cache_read: "0.000000002", discount: 0 },
    context_length: 1_048_576, max_completion_tokens: 393216,
    supported_parameters: ["max_tokens", "reasoning", "tools", "tool_choice", "response_format", "structured_outputs"],
    supports_tool_choice: { auto: true, required: true },
  }
}
function answer(model?: string, content = "hi") {
  return Response.json({
    id: "gen-1", model, provider: "Wafer",
    choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
    usage: { prompt_tokens: 11, completion_tokens: 3, total_tokens: 14, cost: 0.000002,
      prompt_tokens_details: { cached_tokens: 5 } },
  })
}
const error = (code: number, message = "busy") => Response.json({ error: { code, message } }, { status: code })

function setup(
  send: (model: string, init: RequestInit) => Response | Promise<Response>,
  rows: (model: string) => unknown[] = (m) => (m === PRIMARY ? primary : backup).map((tag) => endpoint(m, tag))
) {
  const charges: unknown[] = []
  const posts: RequestInit[] = []
  const health: string[] = []
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    if (url.endsWith("/credits/consume")) {
      charges.push(JSON.parse(String(init.body)))
      return Response.json({ success: true, debited: 1, availableCredits: 99 })
    }
    if (url.endsWith("/endpoints")) {
      expect(new Headers(init.headers).has("authorization")).toBe(false)
      const id = url.split("/models/")[1].replace("/endpoints", "")
      health.push(id)
      return Response.json({ data: { id, endpoints: rows(id) } })
    }
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions")
    posts.push(init)
    return send(JSON.parse(String(init.body)).model, init)
  })
  return { posts, charges, health, body: (index = 0) => JSON.parse(String(posts[index].body)) }
}

function generate(signal?: AbortSignal) {
  return generateText({
    model: getAiLanguageModel(getAiRuntimeConfig("assistant")), prompt: "hello",
    maxRetries: 0, maxOutputTokens: 1500, abortSignal: signal,
  })
}

beforeEach(() => {
  vi.stubEnv("LEADFINDER_AI_MODEL", "")
  vi.stubEnv("OPEN_ROUTER_API_KEY", "test-key")
  vi.stubEnv("OPENROUTER_HTTP_REFERER", "https://leadfinder.example")
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(now += 120_000)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe("serialized OpenRouter chat requests", () => {
  it("sends only the approved exact tags in order and preserves attribution and accounting", async () => {
    const { posts, body, health } = setup((model) => answer(model))
    const result = await generate()
    expect(health).toEqual([PRIMARY])
    expect(posts).toHaveLength(1)
    const headers = new Headers(posts[0].headers)
    expect(headers.get("authorization")).toBe("Bearer test-key")
    expect(headers.get("http-referer")).toBe("https://leadfinder.example")
    expect(headers.get("x-openrouter-title")).toBe("PipeLeads Lead Finder")
    expect(body()).toMatchObject({
      model: PRIMARY, max_tokens: 1500, reasoning: { enabled: false, exclude: true },
      provider: { order: primary, only: primary, allow_fallbacks: true, require_parameters: true,
        max_price: { prompt: 0.1, completion: 0.9 } },
    })
    expect(body()).not.toHaveProperty("models")
    expect(tokenMeter(result.usage, result.providerMetadata)).toEqual({
      providerCostUsd: 0.000002, cachedTokens: 5, upstreamProvider: "Wafer",
    })
  })

  it("lets Wafer take over when Relace loses health, rejects specials and wrong tiers", async () => {
    const { body } = setup((m) => answer(m), (m) => [
      { ...endpoint(m, primary[0]), uptime_last_5m: 99.99 },
      { ...endpoint(m, primary[2]), uptime_last_30m: null },
      { ...endpoint(m, primary[3]), uptime_last_1d: 99 },
      { ...endpoint(m, primary[4]), service_tier: "flex" },
      endpoint(m, "relace/prime"), endpoint(m, "wafer"), endpoint(m, "wafer/us"),
    ])
    await generate()
    expect(body().provider).toMatchObject({
      only: ["wafer/us"], order: ["wafer/us"], max_price: { prompt: 0.036, completion: 0.5 },
    })
  })

  it("qualifies the backup separately when all primary prices are invalid", async () => {
    const { body, posts } = setup(() => answer(), (m) => {
      if (m === BACKUP) return [...primary, "wafer/mxfp4"].map((t) => endpoint(m, t))
      const changes = [{ prompt: "0.000000081" }, { completion: "0.00000051" },
        { discount: 0.2 }, { overrides: [{ start: 1 }] }, { input_cache_read: "0.000000004" }]
      return primary.map((t, i) => {
        const row = endpoint(m, t)
        return { ...row, pricing: { ...row.pricing, ...changes[i] } }
      })
    })
    const result = await generate()
    expect(posts).toHaveLength(1)
    expect(body()).toMatchObject({ model: BACKUP, provider: {
      order: backup, only: backup, max_price: { prompt: 0.195, completion: 0.66 },
    } })
    expect(result.response.modelId).toBe(BACKUP)
  })

  it("preserves strict JSON on a capacity retry and bills the dated backup", async () => {
    const { body, posts } = setup((m) => m === PRIMARY ? error(503) :
      answer("deepseek/deepseek-v4.1-flash-20260910", '{"value":"yes"}'))
    const config = getAiRuntimeConfig("search-interpret")
    const result = await generateText({
      model: getAiLanguageModel(config), maxRetries: 0, prompt: "hello",
      output: Output.object({ schema: z.object({ value: z.string() }) }),
    })
    expect(result.output).toEqual({ value: "yes" })
    expect(posts).toHaveLength(2)
    expect(body(1)).toEqual({ ...body(), model: BACKUP, provider: {
      only: backup, order: backup, allow_fallbacks: true, require_parameters: true,
      max_price: { prompt: 0.195, completion: 0.66 },
    } })
    expect(body(1).response_format).toMatchObject({ type: "json_schema", json_schema: { strict: true } })
    expect(resolveBilledModel(config, result.response.modelId)).toBe(BACKUP)
  })

  it("checks explicit false flags, tool choice and capabilities against the serialized tool request", async () => {
    const { body } = setup((m) => answer(m), (m) => primary.map((t) => {
      const row = endpoint(m, t)
      if (t === "cohere/fp8" || t === "relace/fp4") row.supported_parameters.push("parallel_tool_calls")
      if (t === "relace/fp4") row.supports_tool_choice.required = false
      return row
    }))
    await generateText({
      model: getAiLanguageModel(getAiRuntimeConfig("agent")), maxRetries: 0, prompt: "hello",
      tools: { lookup: tool({ inputSchema: z.object({ name: z.string() }) }) },
      toolChoice: "required", providerOptions: { openrouter: { parallel_tool_calls: false } },
    })
    expect(body()).toMatchObject({
      provider: { order: ["cohere/fp8"], only: ["cohere/fp8"] },
      tool_choice: "required", parallel_tool_calls: false, tools: [{ function: { name: "lookup" } }],
    })
  })

  it("shares a bounded health read and never reuses stale or aliased routes", async () => {
    let expired = false
    const { health, posts } = setup((m) => answer(m), (m) => {
      if (expired && m === PRIMARY) throw new Error("metadata unavailable")
      return [{ ...endpoint(m, primary[0]), name: endpoint(PRIMARY, primary[0]).name }]
    })
    await Promise.all([generate(), generate()])
    expect(health).toEqual([PRIMARY])
    expired = true
    vi.setSystemTime(now + 60_001)
    await expect(generate()).rejects.toThrow(/No verified OpenRouter endpoint/)
    expect(health).toEqual([PRIMARY, PRIMARY, BACKUP])
    expect(posts).toHaveLength(2)
  })

  it.each([400, 401, 402, 403, 422])("stops on HTTP %i", async (code) => {
    const { posts } = setup(() => error(code))
    await expect(generate()).rejects.toThrow()
    expect(posts).toHaveLength(1)
  })

  it("tries each model at most once on transient network and provider failures", async () => {
    const { posts, body } = setup((m) => {
      if (m === PRIMARY) throw new TypeError("fetch failed")
      return error(429)
    })
    await expect(generate()).rejects.toThrow()
    expect(posts).toHaveLength(2)
    expect([body().model, body(1).model]).toEqual([PRIMARY, BACKUP])
  })

  it("preserves the paid backup usage even when structured output fails validation", async () => {
    const { charges, posts } = setup((m) => m === PRIMARY ? error(503) : answer(m, "invalid"))
    const { interpretSearch } = await import("./search-interpret-service")
    const result = await interpretSearch({ text: "dentists", userId: "3f2a1c4e-1b2d-4c3e-8f9a-0b1c2d3e4f5a" })
    expect(result.ok).toBe(false)
    expect(posts).toHaveLength(2)
    expect(charges).toHaveLength(1)
    expect(charges[0]).toMatchObject({
      model: BACKUP, inputTokens: 11, outputTokens: 3, cachedTokens: 5, providerCostUsd: 0.000002,
      metadata: { upstreamProvider: "Wafer", feature: "search-interpret" },
    })
  })

  it("rejects incompatible strict tools without weakening the schema", async () => {
    const { posts } = setup((m) => answer(m))
    await expect(generateText({
      model: getAiLanguageModel(getAiRuntimeConfig("agent")), maxRetries: 0, prompt: "hello",
      tools: { lookup: tool({ inputSchema: z.object({ name: z.string() }) }) },
      providerOptions: { openrouter: { strict_tool_schemas: true, parallel_tool_calls: false } },
    })).rejects.toThrow(/No verified OpenRouter endpoint/)
    expect(posts).toHaveLength(0)
  })

  it("reserves time for one backup after a primary timeout", async () => {
    const { posts } = setup((model) => {
      if (model === PRIMARY) throw new DOMException("timed out", "TimeoutError")
      return answer(model)
    })
    expect((await generate()).response.modelId).toBe(BACKUP)
    expect(posts).toHaveLength(2)
  })

  it("stops on cancellation before switching models", async () => {
    const controller = new AbortController()
    const { posts } = setup(() => { controller.abort(); return error(503) })
    await expect(generate(controller.signal)).rejects.toThrow()
    expect(posts).toHaveLength(1)
  })

  it("does not send custom or picture models through the text policy", async () => {
    const { body, health } = setup((m) => answer(m))
    vi.stubEnv("LEADFINDER_AI_MODEL", "custom/choice")
    vi.stubEnv("LEADFINDER_AGENT_VISION_MODEL", "custom/picture")
    await generate()
    await generateText({ model: getAiLanguageModel(getAgentVisionConfig()), prompt: "photo" })
    expect([body().model, body(1).model]).toEqual(["custom/choice", "custom/picture"])
    expect(health).toEqual([])
    expect(body(1).provider).not.toHaveProperty("only")
  })
})

vi.mock("@/auth", () => ({ auth: async () => ({ user: { id: "3f2a1c4e-1b2d-4c3e-8f9a-0b1c2d3e4f5a" } }) }))
vi.mock("@/lib/credit-guard", () => ({ guardCredits: async () => null }))
vi.mock("@/services/ai-service", () => ({
  getBusinessContext: async () => "company",
  getLeadContext: async () => "lead",
  buildSystemPrompt: () => "context",
  buildUserPrompt: () => "question",
}))
const save = vi.fn()
vi.mock("@/lib/prisma", () => ({ prisma: { aiResult: { create: save } } }))

async function assistant() {
  const { POST } = await import("@/app/api/ai/assistant/route")
  const { NextRequest } = await import("next/server")
  return POST(new NextRequest("https://leadfinder.example/api/ai/assistant", {
    method: "POST", body: JSON.stringify({ actionType: "SUMMARY", leadId: "lead" }),
  }))
}

function stream(fail: boolean) {
  const events = [
    { id: "gen-1", provider: "Relace", choices: [{ index: 0, delta: { role: "assistant", content: "hello" } }] },
    fail ? { error: { code: 503, message: "disconnected" } } : {
      id: "gen-1", provider: "Relace", choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
      usage: { prompt_tokens: 120, completion_tokens: 10, total_tokens: 130, cost: 0.00001,
        prompt_tokens_details: { cached_tokens: 60 } },
    },
  ]
  return new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join("") + "data: [DONE]\n\n",
    { headers: { "content-type": "text/event-stream" } })
}

describe("assistant stream through the SDK and credit adapter", () => {
  it("returns a controlled error without charging when no endpoint qualifies", async () => {
    const { posts, charges } = setup(() => answer(), () => [])
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const response = await assistant()
      expect(response.status).toBe(503)
      expect(await response.json()).toMatchObject({ error: expect.stringContaining("unavailable") })
      expect(posts).toHaveLength(0)
      expect(charges).toHaveLength(0)
    } finally {
      log.mockRestore()
    }
  })

  it("charges the selected backup once even when the stream omits its model ID", async () => {
    const { posts, body, charges } = setup((m) => m === PRIMARY ? error(503) : stream(false))
    expect(await (await assistant()).text()).toBe("hello")
    expect(posts).toHaveLength(2)
    expect(body(1)).toMatchObject({ model: BACKUP, stream: true, stream_options: { include_usage: true } })
    expect(charges).toHaveLength(1)
    expect(charges[0]).toMatchObject({
      model: BACKUP, inputTokens: 120, outputTokens: 10, cachedTokens: 60, providerCostUsd: 0.00001,
      metadata: { upstreamProvider: "Relace", feature: "assistant" },
      idempotencyKey: expect.stringMatching(/^PipeLeads:assistant:/),
    })
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ model: BACKUP }) }))
  })

  it("switches on an initial capacity event before any stream output", async () => {
    const { posts, charges } = setup((m) => m === PRIMARY
      ? new Response(': heartbeat\n\ndata: {"error":{"code":503,"message":"busy"}}\n\n',
          { headers: { "content-type": "text/event-stream" } })
      : stream(false))
    expect(await (await assistant()).text()).toBe("hello")
    expect(posts).toHaveLength(2)
    expect(charges).toHaveLength(1)
    expect(charges[0]).toMatchObject({ model: BACKUP })
  })

  it.each([PRIMARY, BACKUP])("does not replay partial output on %s or duplicate its charge", async (id) => {
    const { posts, charges } = setup((m) => m === id ? stream(true) : error(503))
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const result = await assistant()
      await result.text().catch(() => undefined)
      await vi.waitFor(() => expect(charges).toHaveLength(1))
      expect(posts).toHaveLength(id === PRIMARY ? 1 : 2)
      expect(charges[0]).toMatchObject({ model: id, metadata: { estimatedUsage: true } })
      expect(charges[0]).not.toHaveProperty("providerCostUsd")
    } finally {
      log.mockRestore()
    }
  })
})
