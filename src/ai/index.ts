import "server-only";
/**
 * Server-only provider factory. Selection (see docs/product/ai-layer.md):
 * - `AI_PROVIDER=mock` → MockProvider.
 * - otherwise Gemini when `GEMINI_API_KEY` is set. `GEMINI_MODEL` is a comma-separated list tried
 *   in order (fallbacks cover overload and model retirement); default below.
 * - no key: MockProvider in development, config error in production (never silently fake).
 */
import { GeminiProvider } from "./gemini";
import { MockProvider } from "./mock";
import { AIError, type WardrobeAIProvider } from "./provider";

/** Lite first: ~1s and reliable on the free tier; the larger Flash models were 503/timeouts (ADR 0006). */
export const DEFAULT_GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-3.8-flash"] as const;

export function parseModelList(value: string | undefined): string[] {
  const list = (value ?? "").split(",").map((m) => m.trim()).filter(Boolean);
  return list.length ? list : [...DEFAULT_GEMINI_MODELS];
}

export function getAIProvider(env: NodeJS.ProcessEnv = process.env): WardrobeAIProvider {
  if (env.AI_PROVIDER === "mock") return new MockProvider();
  const key = env.GEMINI_API_KEY?.trim();
  if (key) return new GeminiProvider(key, parseModelList(env.GEMINI_MODEL));
  if (env.NODE_ENV !== "production") return new MockProvider();
  throw new AIError("config", "GEMINI_API_KEY is not configured");
}

export { AIError } from "./provider";
export type { AIImage, WardrobeAIProvider } from "./provider";
