/**
 * Model-output parsing & normalization. All adapters funnel raw text through here so the
 * domain schemas are the single gate between an LLM and the rest of the app.
 */
import { z } from "zod";
import { getSlot, getSlotsFor, type EssentialSlotId } from "@/data/essentials-matrix";
import {
  GarmentLabelSchema,
  PurchaseAnalysisSchema,
  RecommendationItemSchema,
  RecommendationPlanSchema,
  type Gender,
  type GarmentLabel,
  type PurchaseAnalysis,
  type RecommendationPlan,
} from "@/domain/schemas";
import { AIError } from "./provider";

/** Parse JSON text (tolerating ```json fences) and validate against `schema`. */
export function parseModelJson<S extends z.ZodType>(text: string, schema: S): z.infer<S> {
  const stripped = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let raw: unknown;
  try {
    raw = JSON.parse(stripped);
  } catch (cause) {
    throw new AIError("invalid_output", "Model did not return valid JSON", { cause });
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new AIError(
      "invalid_output",
      `Model output failed validation: ${z.prettifyError(result.error)}`,
      { cause: result.error },
    );
  }
  return result.data;
}

/** Drop a slot ID that belongs to the other gender's matrix (models occasionally cross over). */
export function normalizeLabel(label: GarmentLabel, gender: Gender): GarmentLabel {
  const slotId = label.essentialSlotId;
  if (slotId && getSlot(slotId).gender !== gender) {
    return { ...label, essentialSlotId: null };
  }
  return label;
}

export function parseGarmentLabel(text: string, gender: Gender): GarmentLabel {
  return normalizeLabel(parseModelJson(text, GarmentLabelSchema), gender);
}

/** Validate a purchase analysis and drop references to garments not in the closet. */
export function parsePurchaseAnalysis(
  text: string,
  gender: Gender,
  closetIds: ReadonlySet<string>,
): PurchaseAnalysis {
  const a = parseModelJson(text, PurchaseAnalysisSchema);
  return {
    ...a,
    candidate: normalizeLabel(a.candidate, gender),
    overlaps: a.overlaps.filter((o) => closetIds.has(o.garmentId)),
    outfitPairings: a.outfitPairings
      .map((p) => ({ ...p, garmentIds: p.garmentIds.filter((id) => closetIds.has(id)) }))
      .filter((p) => p.garmentIds.length > 0),
  };
}

/** Label schema whose slot enum is restricted to one gender's matrix (tighter constrained decoding). */
function labelSchemaFor(gender: Gender) {
  const ids = getSlotsFor(gender).map((s) => s.id) as [EssentialSlotId, ...EssentialSlotId[]];
  return GarmentLabelSchema.extend({ essentialSlotId: z.enum(ids).nullable() });
}

function toProviderJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const json: Record<string, unknown> = { ...z.toJSONSchema(schema, { io: "output" }) };
  delete json.$schema;
  return json;
}

/** JSON Schemas handed to providers that support constrained decoding. */
export function garmentLabelJsonSchema(gender: Gender): Record<string, unknown> {
  return toProviderJsonSchema(labelSchemaFor(gender));
}

export function purchaseAnalysisJsonSchema(gender: Gender): Record<string, unknown> {
  return toProviderJsonSchema(PurchaseAnalysisSchema.extend({ candidate: labelSchemaFor(gender) }));
}

/** Validate a recommendation plan, keeping only requested slots (deduped) and real closet garment IDs. */
export function parseRecommendationPlan(
  text: string,
  allowedSlotIds: readonly EssentialSlotId[],
  closetIds: ReadonlySet<string>,
): RecommendationPlan {
  const plan = parseModelJson(text, RecommendationPlanSchema);
  const allowed = new Set<string>(allowedSlotIds);
  const seen = new Set<string>();
  const items = [];
  for (const item of plan.items) {
    if (!allowed.has(item.slotId) || seen.has(item.slotId)) continue;
    seen.add(item.slotId);
    items.push({
      ...item,
      outfitPairings: item.outfitPairings
        .map((p) => ({ ...p, garmentIds: p.garmentIds.filter((id) => closetIds.has(id)) }))
        .filter((p) => p.garmentIds.length > 0),
    });
  }
  if (items.length === 0) {
    throw new AIError("invalid_output", "Model returned no matching recommendation slots");
  }
  return { summary: plan.summary, items };
}

export function recommendationPlanJsonSchema(
  candidateSlotIds: readonly [EssentialSlotId, ...EssentialSlotId[]],
): Record<string, unknown> {
  const itemSchema = RecommendationItemSchema.extend({
    slotId: z.enum(candidateSlotIds),
  });
  return toProviderJsonSchema(
    RecommendationPlanSchema.extend({
      items: z.array(itemSchema).min(1).max(candidateSlotIds.length),
    }),
  );
}
