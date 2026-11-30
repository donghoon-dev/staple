"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionUser, requireUser } from "@/server/auth";
import { getProfile } from "@/server/data";
import { processLabelQueue } from "@/server/label-queue";
import { GarmentLabelSchema } from "@/domain/schemas";
import { garmentImagePath, garmentToRow, summarizeDraftStatus, type DraftStatusSummary } from "@/server/rows";
import { GARMENT_BUCKET, getDraft, signImageUrls } from "@/server/data";
import { AI_IMAGE_MAX_BYTES } from "@/lib/downscale-image";
import { redirect } from "next/navigation";
import { getActionLocale, getActionT } from "@/i18n/action-locale";

/** Start a background worker for the signed-in user's queue (no-op if 2 are already running). */
async function kickQueue() {
  const profile = await getProfile();
  if (!profile) return;
  const [supabase, locale] = await Promise.all([createClient(), getActionLocale()]);
  after(() => processLabelQueue(supabase, profile.gender, locale, profile.matrixOverlay));
}

// ───────────── Upload ─────────────
const UploadSchema = z
  .instanceof(File)
  .refine((f) => f.size > 0, "photoEmpty")
  .refine((f) => f.size <= AI_IMAGE_MAX_BYTES, "photoTooLarge")
  .refine((f) => ["image/jpeg", "image/png", "image/webp"].includes(f.type), "photoType");
type UploadIssue = "photoEmpty" | "photoTooLarge" | "photoType";

export type UploadResult = { ok: true; id: string } | { ok: false; error: string };

/** Store one downscaled photo as a queued draft and label it after the response (ADR 0011). */
export async function uploadGarmentPhotoAction(formData: FormData): Promise<UploadResult> {
  const user = await requireUser();
  const t = await getActionT();
  if (!(await getProfile())) return { ok: false, error: t.actions.profileFirst };
  const parsed = UploadSchema.safeParse(formData.get("image"));
  if (!parsed.success) {
    const key = parsed.error.issues[0]?.message as UploadIssue | undefined;
    return { ok: false, error: key && key in t.actions ? t.actions[key] : t.actions.photoInvalid };
  }
  const image = parsed.data;

  const supabase = await createClient();
  const id = crypto.randomUUID();
  const imagePath = garmentImagePath(user.id, id);
  const upload = await supabase.storage.from(GARMENT_BUCKET).upload(imagePath, image, { contentType: image.type });
  if (upload.error) {
    console.error("[uploadGarmentPhotoAction] upload", upload.error.message);
    return { ok: false, error: t.actions.uploadFailed };
  }
  const { error } = await supabase.from("garment_drafts").insert({ id, user_id: user.id, image_path: imagePath });
  if (error) {
    console.error("[uploadGarmentPhotoAction] insert", error.message);
    await supabase.storage.from(GARMENT_BUCKET).remove([imagePath]);
    return { ok: false, error: t.actions.saveFailed };
  }
  await kickQueue();
  return { ok: true, id };
}

// ───────────── Status (polled by the watcher) ─────────────
export type { DraftStatusSummary };

export async function getDraftStatusAction(): Promise<DraftStatusSummary | null> {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("garment_drafts").select("id,status,started_at");
  if (error) return null;
  const { summary, needsKick } = summarizeDraftStatus(data);
  // Recovery: queued work with no live worker, or a dead worker stuck in `labeling` past the stale threshold.
  if (needsKick) await kickQueue();
  return summary;
}

// ───────────── Review ─────────────
const IdSchema = z.uuid();

export async function confirmDraftAction(
  id: string,
  labelJson: string,
  memo: string,
  price = "",
  purchasedOn = "",
): Promise<{ ok: false; error: string }> {
  const user = await requireUser();
  const draft = await getDraft(IdSchema.parse(id));
  if (!draft) redirect("/closet");
  let row;
  try {
    const label = GarmentLabelSchema.parse(JSON.parse(labelJson));
    row = garmentToRow(
      { id: draft.id, userId: user.id, imagePath: draft.imagePath },
      label,
      { memo, price, purchasedOn },
    );
  } catch {
    return { ok: false, error: (await getActionT()).actions.invalidTags };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("garments").insert(row);
  if (error) {
    console.error("[confirmDraftAction]", error.message);
    return { ok: false, error: (await getActionT()).actions.garmentSaveFailed };
  }
  await supabase.from("garment_drafts").delete().eq("id", draft.id);
  revalidatePath("/[lang]/closet", "page");
  revalidatePath("/[lang]/gaps", "page");
  revalidatePath("/[lang]/check", "page");
  redirect(await nextAfterReview(draft.id));
}

/** Replace a draft's photo after cropping so the user can save or re-label the cropped garment. */
export async function replaceDraftPhotoAction(
  id: string,
  formData: FormData,
): Promise<{ ok: true; imageUrl: string | null } | { ok: false; error: string }> {
  const user = await requireUser();
  const t = await getActionT();
  const draftId = IdSchema.safeParse(id);
  if (!draftId.success) return { ok: false, error: t.garment.photoUpdateFailed };

  const parsed = UploadSchema.safeParse(formData.get("image"));
  if (!parsed.success) return { ok: false, error: t.actions.photoInvalid };

  const draft = await getDraft(draftId.data);
  if (!draft) return { ok: false, error: t.garment.photoUpdateFailed };

  const supabase = await createClient();
  const newPath = garmentImagePath(user.id, crypto.randomUUID());
  const upload = await supabase.storage
    .from(GARMENT_BUCKET)
    .upload(newPath, parsed.data, { contentType: parsed.data.type || "image/jpeg" });
  if (upload.error) {
    console.error("[replaceDraftPhotoAction] upload", upload.error.message);
    return { ok: false, error: t.garment.photoUpdateFailed };
  }

  const { error } = await supabase
    .from("garment_drafts")
    .update({ image_path: newPath, updated_at: new Date().toISOString() })
    .eq("id", draft.id);
  if (error) {
    console.error("[replaceDraftPhotoAction] update", error.message);
    await supabase.storage.from(GARMENT_BUCKET).remove([newPath]);
    return { ok: false, error: t.garment.photoUpdateFailed };
  }

  if (draft.imagePath !== newPath) {
    await supabase.storage.from(GARMENT_BUCKET).remove([draft.imagePath]);
  }
  const urls = await signImageUrls([newPath]);
  revalidatePath("/[lang]/closet", "page");
  revalidatePath("/[lang]/closet/review/[id]", "page");
  return { ok: true, imageUrl: urls[newPath] ?? null };
}

export async function discardDraftAction(id: string) {
  await requireUser();
  const draft = await getDraft(IdSchema.parse(id));
  if (draft) {
    const supabase = await createClient();
    await supabase.from("garment_drafts").delete().eq("id", draft.id);
    await supabase.storage.from(GARMENT_BUCKET).remove([draft.imagePath]);
  }
  revalidatePath("/[lang]/closet", "page");
  redirect(await nextAfterReview(id));
}

/** Re-queue a failed or ready draft, optionally with a note that guides the AI. */
export async function relabelDraftAction(id: string, memo: string) {
  await requireUser();
  const draft = await getDraft(IdSchema.parse(id));
  if (!draft) redirect("/closet");
  const supabase = await createClient();
  await supabase
    .from("garment_drafts")
    .update({
      status: "queued",
      memo: memo.trim().slice(0, 1000) || null,
      label: null,
      error: null,
      attempts: 0,
      updated_at: new Date().toISOString(),
    })
    .eq("id", draft.id);
  await kickQueue();
  revalidatePath("/[lang]/closet", "page");
  redirect("/closet");
}

/** After a review, go to the next ready draft so a batch can be reviewed in one pass. */
async function nextAfterReview(doneId: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("garment_drafts")
    .select("id")
    .eq("status", "ready")
    .neq("id", doneId)
    .order("created_at")
    .limit(1);
  const next = data?.[0]?.id;
  return next ? `/closet/review/${next}` : "/closet";
}
