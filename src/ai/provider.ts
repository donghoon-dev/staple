/**
 * Provider-agnostic AI contract (ADR 0004). Adapters (Gemini, mock, future Claude/OpenAI)
 * implement this interface; callers never import a vendor SDK directly.
 * Every adapter MUST validate model output with the domain Zod schemas before returning.
 */
import type { Season } from "@/data/essentials-matrix";
import type { RecommendationReasonTag } from "@/domain/gaps";
import type {
  GarmentLabel,
  Gender,
  MatrixOverlay,
  MatrixProposal,
  OutfitOccasion,
  OutfitSuggestionPlan,
  PurchaseAnalysis,
  RecommendationPlan,
  SlotId,
} from "@/domain/schemas";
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
  /** Optional personal matrix overlay (hidden/promoted/custom slots). */
  overlay?: MatrixOverlay;
  /** Language for human-readable fields (title, type, material). Default English. */
  locale?: Locale;
}

export interface AnalyzePurchaseInput {
  image: AIImage;
  memo?: string;
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  /** Optional personal matrix overlay. */
  overlay?: MatrixOverlay;
  /** Language for human-readable fields (verdict reason, body advice, candidate title, etc.). Default English. */
  locale?: Locale;
}

export interface RecommendEssentialsInput {
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  season: Season;
  /** Optional personal matrix overlay. */
  overlay?: MatrixOverlay;
  /** Deterministically ranked missing slots (top 3–5) to generate tailored specs for. */
  candidates: {
    slotId: SlotId;
    reasons: RecommendationReasonTag[];
    compatibleOwnedCount: number;
  }[];
  locale?: Locale;
}

export interface ProposeMatrixInput {
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  overlay?: MatrixOverlay;
  /** User's free-form lifestyle / wardrobe preference request. */
  request: string;
  locale?: Locale;
}

export interface SuggestOutfitsInput {
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  season: Season;
  occasion: OutfitOccasion;
  /** Optional garment UUID from the closet that every suggested outfit must include. */
  anchorGarmentId?: string;
  locale?: Locale;
}

export interface WardrobeAIProvider {
  /** Stable adapter name shown in UI/logs, e.g. `gemini:gemini-3.8-flash` or `mock`. */
  readonly name: string;
  labelGarment(input: LabelGarmentInput): Promise<GarmentLabel>;
  analyzePurchase(input: AnalyzePurchaseInput): Promise<PurchaseAnalysis>;
  recommendEssentials(input: RecommendEssentialsInput): Promise<RecommendationPlan>;
  proposeMatrixOverlay(input: ProposeMatrixInput): Promise<MatrixProposal>;
  suggestOutfits(input: SuggestOutfitsInput): Promise<OutfitSuggestionPlan>;
}

export type AIErrorCode =
  | "config"
  | "upstream"
  | "rate_limited"
  | "bad_request"
  | "invalid_output"
  | "invalid_input";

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
