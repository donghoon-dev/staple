/**
 * Provider-agnostic AI contract (ADR 0004). Adapters (Gemini, mock, future Claude/OpenAI)
 * implement this interface; callers never import a vendor SDK directly.
 * Every adapter MUST validate model output with the domain Zod schemas before returning.
 */
import type { EssentialSlotId, Season } from "@/data/essentials-matrix";
import type { RecommendationReasonTag } from "@/domain/gaps";
import type { Gender, GarmentLabel, PurchaseAnalysis, RecommendationPlan } from "@/domain/schemas";
import type { Locale } from "@/i18n/locales";
import type { ClosetSnapshot, ProfileSnapshot } from "./snapshot";

export interface AIImage {
  /** e.g. `image/jpeg`, `image/webp`. */
  mimeType: string;
  /** Base64-encoded bytes (no `data:` prefix). */
  base64: string;
}

export interface LabelGarmentInput {
  image: AIImage;
  /** Optional user note ("heavy navy wool coat from last winter"). */
  memo?: string;
  /** Restricts which Essentials Matrix slots the model may assign. */
  gender: Gender;
  /** Language for human-readable fields (title, type, material). Default English. */
  locale?: Locale;
}

export interface AnalyzePurchaseInput {
  image: AIImage;
  memo?: string;
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  /** Language for human-readable fields (verdict reason, body advice, candidate title, etc.). Default English. */
  locale?: Locale;
}

export interface RecommendEssentialsInput {
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  season: Season;
  /** Deterministically ranked missing slots (top 3–5) to generate tailored specs for. */
  candidates: {
    slotId: EssentialSlotId;
    reasons: RecommendationReasonTag[];
    compatibleOwnedCount: number;
  }[];
  locale?: Locale;
}

export interface WardrobeAIProvider {
  /** Stable adapter name shown in UI/logs, e.g. `gemini:gemini-3.8-flash` or `mock`. */
  readonly name: string;
  labelGarment(input: LabelGarmentInput): Promise<GarmentLabel>;
  analyzePurchase(input: AnalyzePurchaseInput): Promise<PurchaseAnalysis>;
  recommendEssentials(input: RecommendEssentialsInput): Promise<RecommendationPlan>;
}

export type AIErrorCode = "config" | "upstream" | "invalid_output" | "invalid_input";

/** Typed error so server actions can map failures to user-facing messages. */
export class AIError extends Error {
  constructor(
    readonly code: AIErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "AIError";
  }
}
