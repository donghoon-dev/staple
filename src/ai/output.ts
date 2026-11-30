/**
 * Model-output parsing & normalization. All adapters funnel raw text through here so the
 * domain schemas are the single gate between an LLM and the rest of the app.
 */
import { z } from "zod";
import { getSlotsFor, type EssentialSlotId } from "@/data/essentials-matrix";
import { normalizeMatrixOverlay, resolveEffectiveMatrix } from "@/domain/matrix";
import {
  categoryHasFitAndWeight,
  GarmentLabelSchema,
  MatrixProposalSchema,
  OutfitSuggestionPlanSchema,
  OutfitSuggestionSchema,
  PurchaseAnalysisSchema,
  RecommendationItemSchema,
  RecommendationPlanSchema,
  StandardSlotIdSchema,
  type GarmentLabel,
  type Gender,
  type MatrixOverlay,
  type MatrixProposal,
  type OutfitSuggestionPlan,
  type PurchaseAnalysis,
  type RecommendationPlan,
  type SlotId,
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

/** Drop slot IDs outside the effective matrix and enforce category-aware fit/weight rules. */
export function normalizeLabel(
  label: GarmentLabel,
  gender: Gender,
  overlay?: MatrixOverlay,
): GarmentLabel {
  const slotId = label.essentialSlotId;
  const allowed = slotId ? new Set<string>(resolveEffectiveMatrix(gender, overlay).map((s) => s.id)) : null;
  const essentialSlotId = slotId && allowed && !allowed.has(slotId) ? null : slotId;
  const hasApparelSpecs = categoryHasFitAndWeight(label.categoryMajor);

  return {
    ...label,
    essentialSlotId,
    weightLevel: hasApparelSpecs ? (label.weightLevel ?? "mid") : null,
    fit: hasApparelSpecs ? (label.fit ?? "regular") : null,
  };
}

export function parseGarmentLabel(
  text: string,
  gender: Gender,
  overlay?: MatrixOverlay,
): GarmentLabel {
  return normalizeLabel(parseModelJson(text, GarmentLabelSchema), gender, overlay);
}

/** Validate a purchase analysis and drop references to garments not in the closet. */
export function parsePurchaseAnalysis(
  text: string,
  gender: Gender,
  closetIds: ReadonlySet<string>,
  overlay?: MatrixOverlay,
): PurchaseAnalysis {
  const a = parseModelJson(text, PurchaseAnalysisSchema);
  return {
    ...a,
    candidate: normalizeLabel(a.candidate, gender, overlay),
    overlaps: a.overlaps.filter((o) => closetIds.has(o.garmentId)),
    outfitPairings: a.outfitPairings
      .map((p) => ({ ...p, garmentIds: p.garmentIds.filter((id) => closetIds.has(id)) }))
      .filter((p) => p.garmentIds.length > 0),
  };
}

/** Label schema whose slot enum is restricted to the user's effective matrix (tighter constrained decoding). */
function labelSchemaFor(gender: Gender, overlay?: MatrixOverlay) {
  const ids = resolveEffectiveMatrix(gender, overlay).map((s) => s.id);
  if (ids.length === 0) {
    return GarmentLabelSchema.extend({ essentialSlotId: z.null() });
  }
  return GarmentLabelSchema.extend({
    essentialSlotId: z.enum(ids as [string, ...string[]]).nullable(),
  });
}

function toProviderJsonSchema(schema: z.ZodType): Record<string, unknown> {
  const json: Record<string, unknown> = { ...z.toJSONSchema(schema, { io: "output" }) };
  delete json.$schema;
  return json;
}

/** JSON Schemas handed to providers that support constrained decoding. */
export function garmentLabelJsonSchema(
  gender: Gender,
  overlay?: MatrixOverlay,
): Record<string, unknown> {
  return toProviderJsonSchema(labelSchemaFor(gender, overlay));
}

export function purchaseAnalysisJsonSchema(
  gender: Gender,
  overlay?: MatrixOverlay,
): Record<string, unknown> {
  return toProviderJsonSchema(
    PurchaseAnalysisSchema.extend({ candidate: labelSchemaFor(gender, overlay) }),
  );
}

/** Validate a recommendation plan, keeping only requested slots (deduped) and real closet garment IDs. */
export function parseRecommendationPlan(
  text: string,
  allowedSlotIds: readonly SlotId[],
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
  candidateSlotIds: readonly [SlotId, ...SlotId[]],
): Record<string, unknown> {
  const itemSchema = RecommendationItemSchema.extend({
    slotId: z.enum(candidateSlotIds as unknown as [string, ...string[]]),
  });
  return toProviderJsonSchema(
    RecommendationPlanSchema.extend({
      items: z.array(itemSchema).min(1).max(candidateSlotIds.length),
    }),
  );
}

function matrixProposalEligibleIds(gender: Gender, overlay?: MatrixOverlay) {
  const norm = normalizeMatrixOverlay(overlay);
  const hiddenSet = new Set<string>(norm.hide);
  const promotedSet = new Set<string>(norm.promote);
  const standard = getSlotsFor(gender);
  const hideable = standard.filter((s) => !hiddenSet.has(s.id)).map((s) => s.id);
  const promotable = standard
    .filter((s) => s.tier === 2 && !hiddenSet.has(s.id) && !promotedSet.has(s.id))
    .map((s) => s.id);
  return { hideable, promotable };
}

/** Validate and sanitize an AI matrix customization proposal against the user's current overlay state. */
export function parseMatrixProposal(
  text: string,
  gender: Gender,
  overlay?: MatrixOverlay,
): MatrixProposal {
  const raw = parseModelJson(text, MatrixProposalSchema);
  const { hideable, promotable } = matrixProposalEligibleIds(gender, overlay);
  const hideAllowed = new Set<EssentialSlotId>(hideable);
  const promoteAllowed = new Set<EssentialSlotId>(promotable);

  const hideSeen = new Set<string>();
  const hide = [];
  for (const h of raw.hide) {
    if (!hideAllowed.has(h.slotId) || hideSeen.has(h.slotId)) continue;
    hideSeen.add(h.slotId);
    hide.push(h);
  }

  const promoteSeen = new Set<string>();
  const promote = [];
  for (const p of raw.promote) {
    if (!promoteAllowed.has(p.slotId) || hideSeen.has(p.slotId) || promoteSeen.has(p.slotId)) {
      continue;
    }
    promoteSeen.add(p.slotId);
    promote.push(p);
  }

  const customSeen = new Set<string>();
  const addCustom = [];
  for (const c of raw.addCustom) {
    const key = c.item.trim().toLowerCase();
    if (!key || customSeen.has(key)) continue;
    customSeen.add(key);
    addCustom.push(c);
  }

  return { summary: raw.summary, hide, promote, addCustom };
}

export function matrixProposalJsonSchema(
  gender: Gender,
  overlay?: MatrixOverlay,
): Record<string, unknown> {
  const { hideable, promotable } = matrixProposalEligibleIds(gender, overlay);
  const hideSlotSchema =
    hideable.length > 0
      ? z.enum(hideable as [EssentialSlotId, ...EssentialSlotId[]])
      : StandardSlotIdSchema;
  const promoteSlotSchema =
    promotable.length > 0
      ? z.enum(promotable as [EssentialSlotId, ...EssentialSlotId[]])
      : StandardSlotIdSchema;

  return toProviderJsonSchema(
    MatrixProposalSchema.extend({
      hide: z
        .array(z.object({ slotId: hideSlotSchema, reason: z.string().min(1).max(200) }))
        .max(hideable.length > 0 ? 8 : 0),
      promote: z
        .array(z.object({ slotId: promoteSlotSchema, reason: z.string().min(1).max(200) }))
        .max(promotable.length > 0 ? 6 : 0),
    }),
  );
}

/** Validate AI outfit suggestions, keeping only real closet garment IDs (deduped) and honoring any anchor garment. */
export function parseOutfitSuggestionPlan(
  text: string,
  closetIds: ReadonlySet<string>,
  anchorGarmentId?: string,
): OutfitSuggestionPlan {
  const raw = parseModelJson(text, OutfitSuggestionPlanSchema);
  const validAnchor = anchorGarmentId && closetIds.has(anchorGarmentId) ? anchorGarmentId : undefined;
  const outfits = [];
  const seenCombos = new Set<string>();

  for (const o of raw.outfits) {
    const deduped = [...new Set(o.garmentIds.filter((id) => closetIds.has(id)))];
    if (validAnchor && !deduped.includes(validAnchor)) {
      deduped.unshift(validAnchor);
    }
    const trimmed = deduped.slice(0, 6);
    if (trimmed.length < 2) continue;

    const comboKey = [...trimmed].sort().join(",");
    if (seenCombos.has(comboKey)) continue;
    seenCombos.add(comboKey);

    outfits.push({
      ...o,
      garmentIds: trimmed,
      missingHint: o.missingHint?.trim() || null,
    });
  }

  if (outfits.length === 0) {
    throw new AIError("invalid_output", "Model returned no valid closet outfit combinations");
  }

  return { summary: raw.summary, outfits };
}

export function outfitSuggestionPlanJsonSchema(
  closetIds: readonly string[],
): Record<string, unknown> {
  const idSchema =
    closetIds.length > 0 ? z.enum(closetIds as [string, ...string[]]) : z.uuid();
  const suggestionSchema = OutfitSuggestionSchema.extend({
    garmentIds: z.array(idSchema).min(2).max(6),
  });
  return toProviderJsonSchema(
    OutfitSuggestionPlanSchema.extend({
      outfits: z.array(suggestionSchema).min(1).max(4),
    }),
  );
}
