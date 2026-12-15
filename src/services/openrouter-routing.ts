import { z } from "zod"

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
export const PRIMARY = "deepseek/deepseek-v4.1-flash-1214"
export const BACKUP = "deepseek/deepseek-v4.1-flash"
type Model = typeof PRIMARY | typeof BACKUP

// Approved standard endpoints in priority order. Ceilings in USD per million
// tokens (prompt, completion, cache read). The API quotes per individual token.
const policies = {
  [PRIMARY]: {
    build: "deepseek/deepseek-v4.1-flash-20261214",
    endpoints: [
      ["relace/fp4", 0.08, 0.10, 0.006],
      ["wafer/us", 0.036, 0.50, 0.01],
      ["morph/fp8", 0.10, 0.40, 0.003],
      ["cohere/fp8", 0.10, 0.50, 0.0025],
      ["particle-ai/us", 0.05, 0.90, 0.003],
    ],
  },
  [BACKUP]: {
    build: "deepseek/deepseek-v4.1-flash-20260910",
    endpoints: [
      ["relace/fp4", 0.15, 0.20, 0.02],
      ["wafer/mxfp4", 0.19, 0.65, 0.012],
      ["cohere/fp8", 0.195, 0.66, 0.003],
    ],
  },
} as const

export function canonicalModel(id: string) {
  const base = id.split(":")[0]
  return ([PRIMARY, BACKUP] as const).find(
    (model) => base === model || base === policies[model].build
  )
}

const rate = z.union([z.number(), z.string().regex(/^\d+(?:\.\d+)?(?:e-?\d+)?$/i)])
  .transform(Number).pipe(z.number().positive())

const endpoint = z.object({
  tag: z.string(),
  model_id: z.string(),
  name: z.string(),
  status: z.literal(0),
  uptime_last_5m: z.literal(100),
  uptime_last_30m: z.literal(100),
  uptime_last_1d: z.literal(100),
  service_tier: z.literal("standard").nullish(),
  pricing: z.object({
    prompt: rate,
    completion: rate,
    input_cache_read: rate,
    discount: z.union([z.literal(0), z.literal("0")]),
    overrides: z.array(z.never()).length(0).nullish(),
    request: z.union([z.literal(0), z.literal("0")]).optional(),
  }),
  // These tags were speed-qualified separately. Honor newer observations
  // when supplied. The public API can return null for this field.
  throughput_last_30m: z.union([z.number().min(150), z.object({ p50: z.number().min(150) })]).nullish(),
  context_length: z.number().positive(),
  max_prompt_tokens: z.number().positive().nullish(),
  max_completion_tokens: z.number().positive().nullish(),
  supported_parameters: z.array(z.string()),
  supports_tool_choice: z.record(z.string(), z.boolean()).nullish(),
})
type Endpoint = z.infer<typeof endpoint>

async function readHealth(model: Model): Promise<Endpoint[]> {
  const response = await fetch(`${OPENROUTER_BASE_URL}/models/${model}/endpoints`, {
    signal: AbortSignal.timeout(2500),
    cache: "no-store",
  })
  if (!response.ok) return []
  const { data } = await response.json()
  if (data?.id !== model || !Array.isArray(data.endpoints)) return []
  return data.endpoints.flatMap((raw: unknown) => {
    const parsed = endpoint.safeParse(raw)
    if (!parsed.success) return []
    const row = parsed.data
    // Reject an undated alias if it rolls forward to a different build.
    return row.model_id === model && row.name.endsWith(` | ${policies[model].build}`) ? [row] : []
  })
}

// Only the two managed models can populate this cache. Coalesce reads, never
// extend expired data on failure, and don't let a caller cancel a shared read.
const cache = new Map<Model, { expires: number; pending: Promise<Endpoint[]> }>()
function health(model: Model) {
  const now = Date.now()
  const current = cache.get(model)
  if (current && current.expires > now) return current.pending
  const pending = readHealth(model).catch(() => [])
  const entry = { expires: now + 60_000, pending }
  cache.set(model, entry)
  void pending.then((rows) => {
    if (!rows.length) entry.expires = now + 5_000
  })
  return pending
}

type ChatBody = {
  model: string
  models?: string[]
  tools?: { function?: { strict?: boolean } }[]
  tool_choice?: string | { type: string }
  response_format?: { type: string }
  max_tokens?: number
  stream?: boolean
}

function providerFor(model: Model, body: ChatBody, endpoints: Endpoint[]) {
  const required = ["tools", "tool_choice", "parallel_tool_calls", "strict_tool_schemas",
    "max_tokens", "reasoning", "temperature", "top_p", "response_format", "stop",
    "top_k", "frequency_penalty", "presence_penalty", "seed"].filter((key) => key in body)
  if (body.tools?.some((t) => t.function?.strict)) required.push("strict_tool_schemas")
  if (body.response_format?.type === "json_schema") required.push("structured_outputs")
  const choice = typeof body.tool_choice === "string" ? body.tool_choice : body.tool_choice?.type
  // Conservative prompt bound including tool schemas, before OpenRouter's
  // own tokenization and context filtering.
  const bytes = Buffer.byteLength(JSON.stringify(body))
  const output = body.max_tokens ?? 0
  const approved = policies[model].endpoints.filter(([tag, input, completion, cached]) => {
    const row = endpoints.find((e) => e.tag === tag)
    if (!row) return false
    return row.pricing.prompt <= input / 1e6 &&
      row.pricing.completion <= completion / 1e6 &&
      row.pricing.input_cache_read <= cached / 1e6 &&
      bytes + output <= row.context_length &&
      bytes <= (row.max_prompt_tokens ?? row.context_length) &&
      output <= (row.max_completion_tokens ?? row.context_length) &&
      required.every((key) => row.supported_parameters.includes(key)) &&
      (!choice || row.supports_tool_choice?.[choice] === true)
  })
  if (!approved.length) return null
  const tags = approved.map(([tag]) => tag)
  return {
    only: tags,
    order: tags,
    require_parameters: true,
    allow_fallbacks: true,
    max_price: {
      prompt: Math.max(...approved.map(([, price]) => price)),
      completion: Math.max(...approved.map(([, , price]) => price)),
    },
  }
}

// A provider may send a capacity error inside an HTTP 200 SSE response.
// Inspect only the first event, without consuming the SDK's copy. Any other
// event (including a tool delta), malformed data or oversized frame commits
// this attempt. Never scan forward through already-generated output.
async function firstEvent(response: Response) {
  const reader = response.clone().body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder()
  let buffer = ""
  try {
    while (buffer.length < 8192) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const line = buffer.split(/\r?\n/).slice(0, -1).find((item) => item.startsWith("data:"))
      if (line) return JSON.parse(line.slice(5))
    }
  } catch {
    // The SDK receives the original stream and handles any parsing error.
  } finally {
    void reader.cancel().catch(() => {})
  }
  return null
}

const transient = new Set([408, 429, 500, 502, 503, 504, 529])

/** Apply the policy to the actual SDK payload, including any explicit false
 * flags. OpenRouter handles provider rotation. Never hand it a shared models
 * list: the backup needs different tags, prices and capabilities. */
export function managedFetch(onRoute?: (id: string) => void): typeof fetch {
  return async (url, init) => {
    const body: ChatBody = JSON.parse(String(init?.body))
    delete body.models
    const deadline = AbortSignal.timeout(120_000)
    const signal = init?.signal ? AbortSignal.any([init.signal, deadline]) : deadline
    for (const model of [PRIMARY, BACKUP] as const) {
      signal.throwIfAborted()
      const provider = providerFor(model, body, await health(model))
      signal.throwIfAborted()
      if (!provider) continue
      onRoute?.(model)
      let response: Response
      // Reserve time for the backup before response headers. The focused
      // Agent already imposes a shorter 45-second deadline on its tool calls.
      const firstAttempt = new AbortController()
      const timeout = model === PRIMARY
        ? setTimeout(() => firstAttempt.abort(), body.tools ? 30_000 : 75_000)
        : undefined
      try {
        response = await fetch(url, {
          ...init,
          signal: AbortSignal.any([signal, firstAttempt.signal]),
          body: JSON.stringify({ ...body, model, provider }),
        })
      } catch (error) {
        signal.throwIfAborted()
        if (firstAttempt.signal.aborted || (model === PRIMARY && error instanceof Error &&
          (error instanceof TypeError || error.name === "TimeoutError"))) continue
        throw error
      } finally {
        clearTimeout(timeout)
      }
      signal.throwIfAborted()
      const streaming = body.stream && response.ok &&
        response.headers.get("content-type")?.includes("text/event-stream")
      if (streaming && model === BACKUP) return response
      if (!response.ok && !transient.has(response.status) && response.status !== 404) return response
      const payload = streaming ? await firstEvent(response) : await response.clone().json().catch(() => null)
      const code = Number(payload?.error?.code ?? response.status)
      const unavailable = code === 404 && /no (?:available )?endpoints/i.test(payload?.error?.message)
      if (model === PRIMARY && (transient.has(code) || unavailable) &&
          !payload?.usage && !payload?.choices?.length &&
          !/policy|moderation|credit|authenticat|invalid (?:input|request)/i.test(payload?.error?.message)) {
        void response.body?.cancel().catch(() => {})
        continue
      }
      // The SDK otherwise substitutes its configured primary if model is absent.
      if (!body.stream && response.ok && payload?.choices?.length && !canonicalModel(String(payload.model))) {
        return Response.json({ ...payload, model }, { headers: response.headers })
      }
      return response
    }
    throw new Error("No verified OpenRouter endpoint is available for this request.")
  }
}
