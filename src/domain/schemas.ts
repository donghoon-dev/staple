/**
 * Domain schemas (Zod) — single source of truth for runtime validation and TS types.
 * Spec: docs/product/domain-schema.md. DB column names are snake_case; app layer is camelCase.
 */
import { z } from "zod";
import { ESSENTIAL_SLOT_IDS, SEASONS, SLOT_CATEGORIES } from "@/data/essentials-matrix";

// ───────────── Enums ─────────────
export const GenderSchema = z.enum(["male", "female"]);
export const SeasonSchema = z.enum(SEASONS);
export const SlotCategorySchema = z.enum(SLOT_CATEGORIES);
export const StandardSlotIdSchema = z.enum(ESSENTIAL_SLOT_IDS);
export const CUSTOM_SLOT_ID_RE = /^U-[a-z0-9]{6,12}$/;
export const CustomSlotIdSchema = z.string().regex(CUSTOM_SLOT_ID_RE, "Invalid custom slot ID");
export const EssentialSlotIdSchema = z.union([StandardSlotIdSchema, CustomSlotIdSchema]);

export const CategoryMajorSchema = z.enum([
  "outerwear",
  "tops",
  "bottoms",
  "skirts_dresses",
  "footwear",
  "accessories",
]);
export const WeightLevelSchema = z.enum(["light", "mid", "heavy"]);
export const FitSchema = z.enum(["slim", "regular", "relaxed", "wide"]);

/** Apparel categories carry fabric weight and fit; footwear and accessories leave them null. */
export function categoryHasFitAndWeight(category: z.infer<typeof CategoryMajorSchema>): boolean {
  return category !== "footwear" && category !== "accessories";
}
export const GarmentRoleSchema = z.enum(["staple", "sub_staple", "accent"]);
export const ColorToneSchema = z.enum(["light_neutral", "dark_neutral", "warm", "cool"]);
export const LifestyleSchema = z.enum([
  "business_formal",
  "business_casual",
  "smart_casual",
  "relaxed_casual",
]);
export const PurchaseVerdictSchema = z.enum(["strong_buy", "conditional_buy", "pass"]);
export const FinalActionSchema = z.enum(["bought", "skipped", "undecided"]);
export const OutfitOccasionSchema = z.enum(["daily", "work", "weekend", "smart"]);
export const OutfitSourceSchema = z.enum(["manual", "ai"]);

// ───────────── F1 · Profile & Personal Matrix Overlay (v0.7.0) ─────────────
export const CustomEssentialSlotSchema = z.object({
  id: CustomSlotIdSchema,
  tier: z.union([z.literal(1), z.literal(2)]).default(1),
  category: SlotCategorySchema,
  item: z.string().trim().min(1).max(80),
  colors: z.array(z.string().trim().min(1).max(30)).min(1).max(4),
  fabric: z.string().trim().min(1).max(120),
  seasons: z.array(SeasonSchema).min(1).max(4),
  tip: z.string().trim().max(240).default(""),
});

export const MatrixOverlaySchema = z.object({
  hide: z.array(StandardSlotIdSchema).default([]),
  promote: z.array(StandardSlotIdSchema).default([]),
  custom: z.array(CustomEssentialSlotSchema).max(20).default([]),
});

export const BodyTraitsSchema = z.object({
  shoulders: z.enum(["narrow", "average", "broad"]).optional(),
  lowerBody: z.enum(["slim", "average", "developed"]).optional(),
  neck: z.enum(["short", "average", "long"]).optional(),
  temperature: z.enum(["runs_cold", "neutral", "runs_hot"]).optional(),
  notes: z.string().max(500).optional(),
});

export const ProfileSchema = z.object({
  userId: z.uuid(),
  gender: GenderSchema,
  heightCm: z.number().min(100).max(230),
  weightKg: z.number().min(30).max(250),
  bodyTraits: BodyTraitsSchema,
  lifestyle: LifestyleSchema,
  avoidNotes: z.string().max(1000).default(""),
  matrixOverlay: MatrixOverlaySchema.default({ hide: [], promote: [], custom: [] }),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});

export const ProfileInputSchema = ProfileSchema.omit({
  userId: true,
  matrixOverlay: true,
  createdAt: true,
  updatedAt: true,
});

// ───────────── F2 · Garment labeling ─────────────
export const GarmentColorsSchema = z.object({
  primary: z.string().min(1),
  secondary: z.array(z.string()).default([]),
  tone: ColorToneSchema,
});

/** Structured output the AI layer must return for a garment photo (+ memo). */
export const GarmentLabelSchema = z.object({
  title: z.string().min(1).max(120),
  categoryMajor: CategoryMajorSchema,
  categoryMinor: z.string().min(1).max(60),
  essentialSlotId: EssentialSlotIdSchema.nullable(),
  colors: GarmentColorsSchema,
  material: z.string().min(1).max(120),
  weightLevel: WeightLevelSchema.nullable(),
  seasons: z.array(SeasonSchema).min(1),
  fit: FitSchema.nullable(),
  role: GarmentRoleSchema,
  /** Model self-reported confidence (0–1) used to highlight tags worth reviewing. */
  confidence: z.number().min(0).max(1).optional(),
});

export const GarmentSchema = GarmentLabelSchema.omit({ confidence: true }).extend({
  id: z.uuid(),
  userId: z.uuid(),
  imagePath: z.string().min(1),
  memo: z.string().max(1000).nullable(),
  price: z.string().max(40).nullable().default(null),
  purchasedOn: z.iso.date().nullable().default(null),
  archivedAt: z.iso.datetime({ offset: true }).nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

// ───────────── F3 · Buy or Pass ─────────────
export const PurchaseAnalysisSchema = z.object({
  verdict: PurchaseVerdictSchema,
  verdictReason: z.string().min(1),
  candidate: GarmentLabelSchema,
  duplicateWarning: z.boolean(),
  overlaps: z.array(z.object({ garmentId: z.uuid(), reason: z.string() })),
  outfitPairings: z
    .array(z.object({ garmentIds: z.array(z.uuid()).min(1), description: z.string() }))
    .max(3),
  bodyFabricAssessment: z.string().min(1),
});

export const PurchaseCheckSchema = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  imagePath: z.string().min(1),
  candidateSummary: z.string(),
  verdict: PurchaseVerdictSchema,
  overlappingGarmentIds: z.array(z.uuid()),
  analysis: PurchaseAnalysisSchema,
  finalAction: FinalActionSchema,
  createdAt: z.iso.datetime({ offset: true }),
});

// ───────────── F4 · Personalized Recommendations ─────────────
export const RecommendationItemSchema = z.object({
  slotId: EssentialSlotIdSchema,
  headline: z.string().min(1).max(120),
  whyNow: z.string().min(1).max(400),
  fitSpec: z.string().min(1).max(300),
  fabricSpec: z.string().min(1).max(300),
  colorSpec: z.string().min(1).max(200),
  /** Short shopping/spec hint used to pre-fill /check note. */
  checkHint: z.string().min(1).max(200),
  outfitPairings: z
    .array(z.object({ garmentIds: z.array(z.uuid()).min(1), description: z.string().min(1) }))
    .max(3),
});

export const RecommendationPlanSchema = z.object({
  summary: z.string().min(1).max(400),
  items: z.array(RecommendationItemSchema).min(1).max(5),
});

// ───────────── F5 · Personal Matrix AI Proposal (v0.7.0) ─────────────
export const MatrixCustomProposalSchema = z.object({
  tier: z.union([z.literal(1), z.literal(2)]),
  category: SlotCategorySchema,
  item: z.string().trim().min(1).max(80),
  colors: z.array(z.string().trim().min(1).max(30)).min(1).max(3),
  fabric: z.string().trim().min(1).max(120),
  seasons: z.array(SeasonSchema).min(1).max(4),
  tip: z.string().trim().max(200).default(""),
  reason: z.string().trim().min(1).max(200),
});

export const MatrixProposalSchema = z.object({
  summary: z.string().trim().min(1).max(400),
  hide: z
    .array(
      z.object({
        slotId: StandardSlotIdSchema,
        reason: z.string().trim().min(1).max(200),
      }),
    )
    .max(8)
    .default([]),
  promote: z
    .array(
      z.object({
        slotId: StandardSlotIdSchema,
        reason: z.string().trim().min(1).max(200),
      }),
    )
    .max(6)
    .default([]),
  addCustom: z.array(MatrixCustomProposalSchema).max(5).default([]),
});

// ───────────── F6 · Saved Outfits & AI Look Suggestions (v0.9.0) ─────────────
export const OutfitInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  garmentIds: z.array(z.uuid()).min(1).max(8),
  seasons: z.array(SeasonSchema).min(1).max(4),
  occasion: OutfitOccasionSchema.default("daily"),
  memo: z.string().trim().max(500).nullable().optional(),
  source: OutfitSourceSchema.default("manual"),
});

export const OutfitSchema = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  name: z.string().min(1).max(80),
  garmentIds: z.array(z.uuid()).min(1).max(8),
  seasons: z.array(SeasonSchema).min(1).max(4),
  occasion: OutfitOccasionSchema,
  memo: z.string().max(500).nullable(),
  source: OutfitSourceSchema,
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});

export const OutfitSuggestionSchema = z.object({
  name: z.string().trim().min(1).max(80),
  garmentIds: z.array(z.uuid()).min(2).max(6),
  occasion: OutfitOccasionSchema,
  seasons: z.array(SeasonSchema).min(1).max(4),
  reason: z.string().trim().min(1).max(300),
  stylingTip: z.string().trim().min(1).max(200),
  missingHint: z.string().trim().max(200).nullable().optional(),
});

export const OutfitSuggestionPlanSchema = z.object({
  summary: z.string().trim().min(1).max(400),
  outfits: z.array(OutfitSuggestionSchema).min(1).max(4),
});

// ───────────── Types ─────────────
export type Gender = z.infer<typeof GenderSchema>;
export type SlotId = z.infer<typeof EssentialSlotIdSchema>;
export type CustomEssentialSlot = z.infer<typeof CustomEssentialSlotSchema>;
export type MatrixOverlay = z.infer<typeof MatrixOverlaySchema>;
export type MatrixCustomProposal = z.infer<typeof MatrixCustomProposalSchema>;
export type MatrixProposal = z.infer<typeof MatrixProposalSchema>;
export type CategoryMajor = z.infer<typeof CategoryMajorSchema>;
export type WeightLevel = z.infer<typeof WeightLevelSchema>;
export type Fit = z.infer<typeof FitSchema>;
export type GarmentRole = z.infer<typeof GarmentRoleSchema>;
export type ColorTone = z.infer<typeof ColorToneSchema>;
export type Lifestyle = z.infer<typeof LifestyleSchema>;
export type BodyTraits = z.infer<typeof BodyTraitsSchema>;
export type Profile = z.infer<typeof ProfileSchema>;
export type ProfileInput = z.infer<typeof ProfileInputSchema>;
export type GarmentColors = z.infer<typeof GarmentColorsSchema>;
export type GarmentLabel = z.infer<typeof GarmentLabelSchema>;
export type Garment = z.infer<typeof GarmentSchema>;
export type PurchaseVerdict = z.infer<typeof PurchaseVerdictSchema>;
export type FinalAction = z.infer<typeof FinalActionSchema>;
export type PurchaseAnalysis = z.infer<typeof PurchaseAnalysisSchema>;
export type PurchaseCheck = z.infer<typeof PurchaseCheckSchema>;
export type RecommendationItem = z.infer<typeof RecommendationItemSchema>;
export type RecommendationPlan = z.infer<typeof RecommendationPlanSchema>;
export type OutfitOccasion = z.infer<typeof OutfitOccasionSchema>;
export type OutfitSource = z.infer<typeof OutfitSourceSchema>;
export type OutfitInput = z.infer<typeof OutfitInputSchema>;
export type Outfit = z.infer<typeof OutfitSchema>;
export type OutfitSuggestion = z.infer<typeof OutfitSuggestionSchema>;
export type OutfitSuggestionPlan = z.infer<typeof OutfitSuggestionPlanSchema>;
