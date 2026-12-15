import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AiNotConfiguredError,
  OPENROUTER_TEXT_FALLBACK_MODELS,
  OPENROUTER_TEXT_MODEL,
  OPENROUTER_VISION_MODEL,
  describeAiError,
  getAgentVisionConfig,
  getAiLanguageModel,
  getAiRuntimeConfig,
  getOpenRouterApiKey,
  resolveBilledModel,
} from "./ai-runtime"

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("AI runtime — OpenRouter model selection", () => {
  it("defaults every feature to OpenRouter 1214 with the undated V4.1 fallback", () => {
    vi.stubEnv("LEADFINDER_AI_MODEL", "")
    for (const feature of ["assistant", "agent", "scoring", "search-interpret"] as const) {
      expect(getAiRuntimeConfig(feature)).toEqual({
        provider: "openrouter",
        model: "deepseek/deepseek-v4.1-flash-1214",
        fallbackModels: ["deepseek/deepseek-v4.1-flash"],
      })
    }
    expect(OPENROUTER_TEXT_MODEL).toBe("deepseek/deepseek-v4.1-flash-1214")
    expect(OPENROUTER_TEXT_FALLBACK_MODELS).toEqual(["deepseek/deepseek-v4.1-flash"])
  })

  it("uses the vision model only for Agent runs with a picture", () => {
    vi.stubEnv("LEADFINDER_AGENT_VISION_MODEL", "")
    expect(OPENROUTER_VISION_MODEL).toBe("google/gemini-3.7-flash")
    expect(getAgentVisionConfig()).toEqual({
      provider: "openrouter",
      model: "google/gemini-3.7-flash",
      fallbackModels: [],
    })
    vi.stubEnv("LEADFINDER_AGENT_VISION_MODEL", " google/other-vision ")
    expect(getAgentVisionConfig().model).toBe("google/other-vision")
  })

  it("lets LEADFINDER_AI_MODEL override the primary model", () => {
    vi.stubEnv("LEADFINDER_AI_MODEL", "  deepseek/deepseek-v4-flash-0731 ")
    const config = getAiRuntimeConfig("assistant")
    expect(config.model).toBe("deepseek/deepseek-v4-flash-0731")
    // The fallback never duplicates the primary.
    expect(config.fallbackModels).toEqual([])
  })

  it("reads OPEN_ROUTER_API_KEY first and OPENROUTER_API_KEY as a fallback", () => {
    vi.stubEnv("OPEN_ROUTER_API_KEY", "")
    vi.stubEnv("OPENROUTER_API_KEY", "")
    expect(getOpenRouterApiKey()).toBeUndefined()
    vi.stubEnv("OPENROUTER_API_KEY", "second")
    expect(getOpenRouterApiKey()).toBe("second")
    vi.stubEnv("OPEN_ROUTER_API_KEY", "first")
    expect(getOpenRouterApiKey()).toBe("first")
  })

  it("refuses to build a model without a key", () => {
    vi.stubEnv("OPEN_ROUTER_API_KEY", "")
    vi.stubEnv("OPENROUTER_API_KEY", "")
    expect(() => getAiLanguageModel(getAiRuntimeConfig("assistant"))).toThrow(AiNotConfiguredError)
  })

  it("builds an OpenRouter chat model for the configured id", () => {
    vi.stubEnv("OPEN_ROUTER_API_KEY", "test-key")
    vi.stubEnv("LEADFINDER_AI_MODEL", "")
    const model = getAiLanguageModel(getAiRuntimeConfig("scoring"))
    expect(model.modelId).toBe("deepseek/deepseek-v4.1-flash-1214")
    expect(model.provider).toMatch(/openrouter/)
  })
})

describe("resolveBilledModel", () => {
  const config = {
    provider: "openrouter" as const,
    model: OPENROUTER_TEXT_MODEL,
    fallbackModels: OPENROUTER_TEXT_FALLBACK_MODELS,
  }

  it("distinguishes the two dated builds despite the common prefix", () => {
    expect(resolveBilledModel(config, "deepseek/deepseek-v4.1-flash-20261214")).toBe(OPENROUTER_TEXT_MODEL)
    expect(resolveBilledModel(config, "deepseek/deepseek-v4.1-flash-1214:exacto")).toBe(OPENROUTER_TEXT_MODEL)
    expect(resolveBilledModel(config, "deepseek/deepseek-v4.1-flash-20260910")).toBe(OPENROUTER_TEXT_FALLBACK_MODELS[0])
    expect(resolveBilledModel(config, "deepseek/deepseek-v4.1-flash")).toBe(OPENROUTER_TEXT_FALLBACK_MODELS[0])
    expect(resolveBilledModel(config, undefined)).toBe(OPENROUTER_TEXT_MODEL)
    expect(resolveBilledModel(config, "untrusted/id")).toBe(OPENROUTER_TEXT_MODEL)
  })
})

describe("describeAiError", () => {
  it("never leaks keys or bearer tokens into logs", () => {
    const described = describeAiError(
      Object.assign(new Error("401 bad key sk-or-v1-abcdef1234567890 Bearer abc.def"), {
        name: "AI_APICallError",
        statusCode: 401,
      })
    )
    expect(described).toMatchObject({ provider: "openrouter", name: "AI_APICallError", statusCode: 401 })
    expect(String(described.message)).not.toContain("abcdef1234567890")
    expect(String(described.message)).not.toContain("abc.def")
  })
})
