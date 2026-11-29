/**
 * DB row (snake_case) ⇄ domain (camelCase) mapping for Supabase tables.
 * Rows are validated through the Zod domain schemas so bad data never reaches the UI or prompts.
 */
import { z } from "zod";
import {
  GarmentLabelSchema,
  GarmentSchema,
  ProfileInputSchema,
  ProfileSchema,
  type Garment,
  type GarmentLabel,
  type Profile,
  type ProfileInput,
} from "@/domain/schemas";

export interface ProfileRow {
  user_id: string;
  gender: string;
  height_cm: number | string;
  weight_kg: number | string;
  body_traits: unknown;
  lifestyle: string;
  avoid_notes: string;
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
  weight_level: string;
  seasons: string[];
  fit: string;
  role: string;
  memo: string | null;
  archived_at: string | null;
  created_at: string;
}

export function profileFromRow(row: ProfileRow): Profile {
  return ProfileSchema.parse({
    userId: row.user_id,
    gender: row.gender,
    heightCm: Number(row.height_cm),
    weightKg: Number(row.weight_kg),
    bodyTraits: row.body_traits ?? {},
    lifestyle: row.lifestyle,
    avoidNotes: row.avoid_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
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
    archivedAt: row.archived_at,
    createdAt: row.created_at,
  });
}

export function garmentToRow(
  ids: { id: string; userId: string; imagePath: string },
  label: GarmentLabel,
  memo: string | null,
) {
  const l = GarmentLabelSchema.parse(label);
  return {
    id: ids.id,
    user_id: ids.userId,
    image_path: ids.imagePath,
    title: l.title.trim(),
    category_major: l.categoryMajor,
    category_minor: l.categoryMinor.trim(),
    essential_slot_id: l.essentialSlotId,
    colors: l.colors,
    material: l.material.trim(),
    weight_level: l.weightLevel,
    seasons: l.seasons,
    fit: l.fit,
    role: l.role,
    memo: memo?.trim() || null,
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
