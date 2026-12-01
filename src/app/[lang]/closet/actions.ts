"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AIError, getAIProvider } from "@/ai";
import { planOutfitCleanupForDeletedGarment } from "@/domain/outfits";
import { GarmentLabelSchema, type Garment, type GarmentLabel } from "@/domain/schemas";
import { getActionLocale, getActionT } from "@/i18n/action-locale";
import { AI_IMAGE_MAX_BYTES } from "@/lib/downscale-image";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth";
import { GARMENT_BUCKET, getGarment, getProfile, listOutfitsForGarment, signImageUrls } from "@/server/data";
import {
  garmentFromRow,
  garmentImagePath,
  garmentUpdateToRow,
  type GarmentMetaInput,
  type GarmentRow,
} from "@/server/rows";

const IdSchema = z.uuid();

const PhotoSchema = z
  .instanceof(File)
  .refine((f) => f.size > 0, "photoEmpty")
  .refine((f) => f.size <= AI_IMAGE_MAX_BYTES, "photoTooLarge")
  .refine((f) => ["image/jpeg", "image/png", "image/webp"].includes(f.type), "photoType");

/** Update a saved garment's tags, price, purchase date, and note (RLS limits this to the owner). */
export async function updateGarmentAction(
  id: string,
  labelJson: string,
  meta: GarmentMetaInput,
): Promise<{ ok: true; garment: Garment } | { ok: false; error: string }> {
  await requireUser();
  const t = await getActionT();
  const garmentId = IdSchema.safeParse(id);
  if (!garmentId.success) return { ok: false, error: t.actions.garmentUpdateFailed };

  let patch;
  try {
    const label = GarmentLabelSchema.parse(JSON.parse(labelJson));
    patch = garmentUpdateToRow(label, meta);
  } catch {
    return { ok: false, error: t.actions.invalidTags };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("garments")
    .update(patch)
    .eq("id", garmentId.data)
    .select("*")
    .single();
  if (error || !data) {
    console.error("[updateGarmentAction]", error?.message);
    return { ok: false, error: t.actions.garmentUpdateFailed };
  }

  revalidatePath("/[lang]/closet", "page");
  revalidatePath("/[lang]/closet/[id]", "page");
  revalidatePath("/[lang]/gaps", "page");
  revalidatePath("/[lang]/check", "page");
  return { ok: true, garment: garmentFromRow(data as GarmentRow) };
}

/**
 * Replace a saved garment's photo (e.g. after cropping an uncropped full-body shot).
 * Uploads to a fresh path (uses existing INSERT + DELETE storage RLS and busts browser caches),
 * updates `garments.image_path`, then removes the previous object.
 */
export async function replaceGarmentPhotoAction(
  id: string,
  formData: FormData,
): Promise<{ ok: true; imageUrl: string | null; imagePath: string } | { ok: false; error: string }> {
  const user = await requireUser();
  const t = await getActionT();
  const garmentId = IdSchema.safeParse(id);
  if (!garmentId.success) return { ok: false, error: t.garment.photoUpdateFailed };

  const parsed = PhotoSchema.safeParse(formData.get("image"));
  if (!parsed.success) return { ok: false, error: t.actions.photoInvalid };

  const existing = await getGarment(garmentId.data);
  if (!existing) return { ok: false, error: t.garment.photoUpdateFailed };

  const supabase = await createClient();
  const newPath = garmentImagePath(user.id, crypto.randomUUID());
  const upload = await supabase.storage
    .from(GARMENT_BUCKET)
    .upload(newPath, parsed.data, { contentType: parsed.data.type || "image/jpeg" });
  if (upload.error) {
    console.error("[replaceGarmentPhotoAction] upload", upload.error.message);
    return { ok: false, error: t.garment.photoUpdateFailed };
  }

  const { error } = await supabase.from("garments").update({ image_path: newPath }).eq("id", existing.id);
  if (error) {
    console.error("[replaceGarmentPhotoAction] update", error.message);
    await supabase.storage.from(GARMENT_BUCKET).remove([newPath]);
    return { ok: false, error: t.garment.photoUpdateFailed };
  }

  if (existing.imagePath !== newPath) {
    const removed = await supabase.storage.from(GARMENT_BUCKET).remove([existing.imagePath]);
    if (removed.error) console.error("[replaceGarmentPhotoAction] remove old", removed.error.message);
  }

  const urls = await signImageUrls([newPath]);
  revalidatePath("/[lang]/closet", "page");
  revalidatePath("/[lang]/closet/[id]", "page");
  revalidatePath("/[lang]/gaps", "page");
  revalidatePath("/[lang]/check", "page");
  return { ok: true, imageUrl: urls[newPath] ?? null, imagePath: newPath };
}

/**
 * Re-run AI labeling on a saved garment's current photo without overwriting the DB yet.
 * Returns the fresh `GarmentLabel` so the user can review and save in the edit form.
 */
export async function relabelGarmentAction(
  id: string,
  memo?: string,
): Promise<{ ok: true; label: GarmentLabel; provider: string } | { ok: false; error: string }> {
  await requireUser();
  const [t, locale, profile] = await Promise.all([getActionT(), getActionLocale(), getProfile()]);
  const garmentId = IdSchema.safeParse(id);
  if (!garmentId.success) return { ok: false, error: t.garment.relabelFailed };

  const existing = await getGarment(garmentId.data);
  if (!existing) return { ok: false, error: t.garment.relabelFailed };

  const supabase = await createClient();
  const downloaded = await supabase.storage.from(GARMENT_BUCKET).download(existing.imagePath);
  if (downloaded.error || !downloaded.data) {
    console.error("[relabelGarmentAction] download", downloaded.error?.message);
    return { ok: false, error: t.garment.relabelFailed };
  }

  const base64 = Buffer.from(await downloaded.data.arrayBuffer()).toString("base64");
  const gender = profile?.gender ?? (existing.essentialSlotId?.startsWith("W-") ? "female" : "male");
  const hint = (memo ?? existing.memo ?? "").trim().slice(0, 1000) || undefined;

  const provider = getAIProvider();
  try {
    const label = await provider.labelGarment({
      image: { mimeType: downloaded.data.type || "image/jpeg", base64 },
      memo: hint,
      gender,
      overlay: profile?.matrixOverlay,
      locale,
    });
    return { ok: true, label, provider: provider.name };
  } catch (err) {
    console.error("[relabelGarmentAction] ai", err);
    if (err instanceof AIError && err.code in t.labelErrors) {
      return { ok: false, error: t.labelErrors[err.code] };
    }
    return { ok: false, error: t.garment.relabelFailed };
  }
}

/** Archive or restore a saved garment (archived pieces are hidden from active closet, gaps, and AI). */
export async function setGarmentArchivedAction(
  id: string,
  archived: boolean,
): Promise<{ ok: true; garment: Garment } | { ok: false; error: string }> {
  await requireUser();
  const t = await getActionT();
  const garmentId = IdSchema.safeParse(id);
  if (!garmentId.success) return { ok: false, error: t.garment.archiveFailed };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("garments")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", garmentId.data)
    .select("*")
    .single();
  if (error || !data) {
    console.error("[setGarmentArchivedAction]", error?.message);
    return { ok: false, error: t.garment.archiveFailed };
  }

  revalidatePath("/[lang]/closet", "page");
  revalidatePath("/[lang]/closet/[id]", "page");
  revalidatePath("/[lang]/gaps", "page");
  revalidatePath("/[lang]/check", "page");
  return { ok: true, garment: garmentFromRow(data as GarmentRow) };
}

/** Permanently delete a garment, its photo, and clean up references in saved outfits (RLS limits to owner). */
export async function deleteGarmentAction(formData: FormData) {
  await requireUser();
  const id = IdSchema.parse(formData.get("id"));
  const [garment, affectedOutfits] = await Promise.all([getGarment(id), listOutfitsForGarment(id)]);
  if (!garment) redirect("/closet");

  const supabase = await createClient();
  const { error } = await supabase.from("garments").delete().eq("id", id);
  if (error) throw new Error(`delete garment: ${error.message}`);

  const removed = await supabase.storage.from(GARMENT_BUCKET).remove([garment.imagePath]);
  if (removed.error) console.error("[deleteGarmentAction] storage", removed.error.message);

  // Keep saved outfits tidy: remove deleted garment ID, or drop outfits that become empty.
  if (affectedOutfits.length > 0) {
    const plan = planOutfitCleanupForDeletedGarment(affectedOutfits, id);
    const now = new Date().toISOString();
    await Promise.all([
      ...plan.toDelete.map(async (outfitId) => {
        const res = await supabase.from("outfits").delete().eq("id", outfitId);
        if (res.error) console.error("[deleteGarmentAction] delete empty outfit", res.error.message);
      }),
      ...plan.toUpdate.map(async ({ id: outfitId, garmentIds }) => {
        const res = await supabase
          .from("outfits")
          .update({ garment_ids: garmentIds, updated_at: now })
          .eq("id", outfitId);
        if (res.error) console.error("[deleteGarmentAction] update outfit", res.error.message);
      }),
    ]);
  }

  revalidatePath("/[lang]/closet", "page");
  revalidatePath("/[lang]/gaps", "page");
  revalidatePath("/[lang]/check", "page");
  redirect("/closet");
}
