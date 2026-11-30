"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { GarmentLabelSchema, type Garment } from "@/domain/schemas";
import { getActionT } from "@/i18n/action-locale";
import { AI_IMAGE_MAX_BYTES } from "@/lib/downscale-image";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth";
import { GARMENT_BUCKET, getGarment, signImageUrls } from "@/server/data";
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

/** Permanently delete a garment and its photo (RLS limits this to the owner). */
export async function deleteGarmentAction(formData: FormData) {
  await requireUser();
  const id = IdSchema.parse(formData.get("id"));
  const garment = await getGarment(id);
  if (!garment) redirect("/closet");

  const supabase = await createClient();
  const { error } = await supabase.from("garments").delete().eq("id", id);
  if (error) throw new Error(`delete garment: ${error.message}`);
  const removed = await supabase.storage.from(GARMENT_BUCKET).remove([garment.imagePath]);
  if (removed.error) console.error("[deleteGarmentAction] storage", removed.error.message);
  revalidatePath("/[lang]/closet", "page");
  revalidatePath("/[lang]/gaps", "page");
  revalidatePath("/[lang]/check", "page");
  redirect("/closet");
}
