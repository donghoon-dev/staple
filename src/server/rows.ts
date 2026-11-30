/**
 * DB row (snake_case) ⇄ domain (camelCase) mapping for Supabase tables.
 * Rows are validated through the Zod domain schemas so bad data never reaches the UI or prompts.
 */
import { z } from "zod";
import { EMPTY_MATRIX_OVERLAY, normalizeMatrixOverlay } from "@/domain/matrix";
import {
  categoryHasFitAndWeight,
  GarmentLabelSchema,
  GarmentSchema,
  MatrixOverlaySchema,
  OutfitInputSchema,
  OutfitSchema,
  ProfileInputSchema,
  ProfileSchema,
  PurchaseAnalysisSchema,
  PurchaseCheckSchema,
  type Garment,
  type GarmentLabel,
  type MatrixOverlay,
  type Outfit,
  type OutfitInput,
  type Profile,
  type ProfileInput,
  type PurchaseAnalysis,
  type PurchaseCheck,
} from "@/domain/schemas";

export interface ProfileRow {
  user_id: string;
  gender: string;
  height_cm: number | string;
  weight_kg: number | string;
  body_traits: unknown;
  lifestyle: string;
  avoid_notes: string;
  matrix_overlay?: unknown;
  created_at: string;
  updated_at: string;
}

export interface GarmentRow {
  id: string;
  user_id: string;
  image_path: string;
  title: string;
  category_major: string;
  category_minor: string;
  essential_slot_id: string | null;
  colors: unknown;
  material: string;
  weight_level: string | null;
  seasons: string[];
  fit: string | null;
  role: string;
  memo: string | null;
  price?: string | null;
  purchased_on?: string | null;
  archived_at: string | null;
  created_at: string;
}

export function profileFromRow(row: ProfileRow): Profile {
  const rawOverlay = MatrixOverlaySchema.catch(EMPTY_MATRIX_OVERLAY).parse(row.matrix_overlay ?? {});
  return ProfileSchema.parse({
    userId: row.user_id,
    gender: row.gender,
    heightCm: Number(row.height_cm),
    weightKg: Number(row.weight_kg),
    bodyTraits: row.body_traits ?? {},
    lifestyle: row.lifestyle,
    avoidNotes: row.avoid_notes,
    matrixOverlay: normalizeMatrixOverlay(rawOverlay),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export function matrixOverlayToRowPatch(overlay: MatrixOverlay, now: Date) {
  const parsed = normalizeMatrixOverlay(MatrixOverlaySchema.parse(overlay));
  return {
    matrix_overlay: parsed,
    updated_at: now.toISOString(),
  };
}

export function profileToRow(userId: string, input: ProfileInput, now: Date) {
  const p = ProfileInputSchema.parse(input);
  return {
    user_id: userId,
    gender: p.gender,
    height_cm: p.heightCm,
    weight_kg: p.weightKg,
    body_traits: p.bodyTraits,
    lifestyle: p.lifestyle,
    avoid_notes: p.avoidNotes,
    updated_at: now.toISOString(),
  };
}

export function garmentFromRow(row: GarmentRow): Garment {
  return GarmentSchema.parse({
    id: row.id,
    userId: row.user_id,
    imagePath: row.image_path,
    title: row.title,
    categoryMajor: row.category_major,
    categoryMinor: row.category_minor,
    essentialSlotId: row.essential_slot_id,
    colors: row.colors,
    material: row.material,
    weightLevel: row.weight_level,
    seasons: row.seasons,
    fit: row.fit,
    role: row.role,
    memo: row.memo,
    price: row.price ?? null,
    purchasedOn: row.purchased_on ?? null,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
  });
}

export interface GarmentMetaInput {
  memo?: string | null;
  price?: string | null;
  purchasedOn?: string | null;
}

const IsoDateSchema = z.iso.date();

function normalizePurchasedOn(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  return IsoDateSchema.parse(trimmed);
}

export function garmentUpdateToRow(label: GarmentLabel, meta: string | null | GarmentMetaInput) {
  const l = GarmentLabelSchema.parse(label);
  const secondary = l.colors.secondary.map((c) => c.trim()).filter(Boolean);
  const fields: GarmentMetaInput = typeof meta === "string" || meta === null ? { memo: meta } : meta;
  const hasApparelSpecs = categoryHasFitAndWeight(l.categoryMajor);
  return {
    title: l.title.trim(),
    category_major: l.categoryMajor,
    category_minor: l.categoryMinor.trim(),
    essential_slot_id: l.essentialSlotId,
    colors: {
      primary: l.colors.primary.trim(),
      secondary,
      tone: l.colors.tone,
    },
    material: l.material.trim(),
    weight_level: hasApparelSpecs ? (l.weightLevel ?? "mid") : null,
    seasons: l.seasons,
    fit: hasApparelSpecs ? (l.fit ?? "regular") : null,
    role: l.role,
    memo: fields.memo?.trim().slice(0, 1000) || null,
    price: fields.price?.trim().slice(0, 40) || null,
    purchased_on: normalizePurchasedOn(fields.purchasedOn),
  };
}

export function garmentToRow(
  ids: { id: string; userId: string; imagePath: string },
  label: GarmentLabel,
  meta: string | null | GarmentMetaInput,
) {
  return {
    id: ids.id,
    user_id: ids.userId,
    image_path: ids.imagePath,
    ...garmentUpdateToRow(label, meta),
  };
}

/** Storage object key for a garment photo: first folder must be the owner's id (bucket RLS). */
export function garmentImagePath(userId: string, garmentId: string) {
  return `${userId}/${garmentId}.jpg`;
}

// ───────────── Drafts (ADR 0011) ─────────────
export const DRAFT_STATUSES = ["queued", "labeling", "ready", "failed"] as const;
export type DraftStatus = (typeof DRAFT_STATUSES)[number];

export interface DraftRow {
  id: string;
  user_id: string;
  image_path: string;
  memo: string | null;
  status: string;
  label: unknown;
  provider: string | null;
  error: string | null;
  attempts: number;
  started_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GarmentDraft {
  id: string;
  imagePath: string;
  memo: string | null;
  status: DraftStatus;
  /** Present when `ready`; null if missing or no longer valid against the schema. */
  label: GarmentLabel | null;
  provider: string | null;
  error: string | null;
  attempts: number;
  createdAt: string;
}

export const STALE_LABELING_MS = 180_000;

export interface DraftStatusSummary {
  queued: number;
  labeling: number;
  failed: number;
  readyIds: string[];
  failedIds: string[];
}

export function summarizeDraftStatus(
  rows: readonly { id: string; status: string; started_at: string | null }[],
  nowMs: number = Date.now(),
): { summary: DraftStatusSummary; needsKick: boolean } {
  const summary: DraftStatusSummary = {
    queued: 0,
    labeling: 0,
    failed: 0,
    readyIds: [],
    failedIds: [],
  };
  let staleLabeling = 0;
  for (const d of rows) {
    if (d.status === "ready") summary.readyIds.push(d.id);
    else if (d.status === "queued") summary.queued++;
    else if (d.status === "labeling") {
      summary.labeling++;
      if (d.started_at && nowMs - Date.parse(d.started_at) > STALE_LABELING_MS) {
        staleLabeling++;
      }
    } else if (d.status === "failed") {
      summary.failed++;
      summary.failedIds.push(d.id);
    }
  }
  const needsKick = (summary.queued > 0 && summary.labeling === 0) || staleLabeling > 0;
  return { summary, needsKick };
}

export function draftFromRow(row: DraftRow): GarmentDraft {
  const label = row.label == null ? null : GarmentLabelSchema.safeParse(row.label);
  return {
    id: row.id,
    imagePath: row.image_path,
    memo: row.memo,
    status: z.enum(DRAFT_STATUSES).parse(row.status),
    label: label?.success ? label.data : null,
    provider: row.provider,
    error: row.error,
    attempts: row.attempts,
    createdAt: row.created_at,
  };
}

// ───────────── Purchase checks (v0.5.0) ─────────────
export interface PurchaseCheckRow {
  id: string;
  user_id: string;
  image_path: string;
  candidate_summary: string;
  verdict: string;
  overlapping_garment_ids: string[];
  analysis_json: unknown;
  final_action: string;
  created_at: string;
}

/** Storage object key for a Buy-or-Pass candidate photo; keeps `<user_id>/` first for bucket RLS. */
export function checkImagePath(userId: string, checkId: string) {
  return `${userId}/checks/${checkId}.jpg`;
}

export function purchaseCheckFromRow(row: PurchaseCheckRow): PurchaseCheck {
  return PurchaseCheckSchema.parse({
    id: row.id,
    userId: row.user_id,
    imagePath: row.image_path,
    candidateSummary: row.candidate_summary,
    verdict: row.verdict,
    overlappingGarmentIds: row.overlapping_garment_ids,
    analysis: row.analysis_json,
    finalAction: row.final_action,
    createdAt: row.created_at,
  });
}

export function purchaseCheckToRow(
  ids: { id: string; userId: string; imagePath: string },
  analysis: PurchaseAnalysis,
) {
  const a = PurchaseAnalysisSchema.parse(analysis);
  return {
    id: ids.id,
    user_id: ids.userId,
    image_path: ids.imagePath,
    candidate_summary: a.candidate.title.trim(),
    verdict: a.verdict,
    overlapping_garment_ids: a.overlaps.map((o) => o.garmentId),
    analysis_json: a,
    final_action: "undecided" as const,
  };
}

// ───────────── Saved outfits (v0.9.0) ─────────────
export interface OutfitRow {
  id: string;
  user_id: string;
  name: string;
  garment_ids: string[];
  seasons: string[];
  occasion: string;
  memo: string | null;
  source: string;
  created_at: string;
  updated_at: string;
}

export function outfitFromRow(row: OutfitRow): Outfit {
  return OutfitSchema.parse({
    id: row.id,
    userId: row.user_id,
    name: row.name,
    garmentIds: row.garment_ids,
    seasons: row.seasons,
    occasion: row.occasion,
    memo: row.memo,
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export function outfitUpdateToRow(input: OutfitInput, now: Date) {
  const o = OutfitInputSchema.parse(input);
  const garmentIds = [...new Set(o.garmentIds)];
  return {
    name: o.name.trim(),
    garment_ids: garmentIds,
    seasons: o.seasons,
    occasion: o.occasion,
    memo: o.memo?.trim().slice(0, 500) || null,
    updated_at: now.toISOString(),
  };
}

export function outfitToRow(ids: { id: string; userId: string }, input: OutfitInput, now: Date) {
  const o = OutfitInputSchema.parse(input);
  return {
    id: ids.id,
    user_id: ids.userId,
    source: o.source,
    ...outfitUpdateToRow(o, now),
  };
}
