"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { AIError, getAIProvider } from "@/ai";
import { toClosetSnapshot, toProfileSnapshot } from "@/ai/snapshot";
import { FinalActionSchema, type FinalAction, type PurchaseCheck } from "@/domain/schemas";
import { getActionLocale, getActionT } from "@/i18n/action-locale";
import { AI_IMAGE_MAX_BYTES } from "@/lib/downscale-image";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "./auth";
import { GARMENT_BUCKET, getProfile, getPurchaseCheck, listGarments, signImageUrls } from "./data";
import {
  checkImagePath,
  garmentImagePath,
  garmentToRow,
  purchaseCheckFromRow,
  purchaseCheckToRow,
  type PurchaseCheckRow,
} from "./rows";

const UploadSchema = z
  .instanceof(File)
  .refine((f) => f.size > 0, "photoEmpty")
  .refine((f) => f.size <= AI_IMAGE_MAX_BYTES, "photoTooLarge")
  .refine((f) => ["image/jpeg", "image/png", "image/webp"].includes(f.type), "photoType");
type UploadIssue = "photoEmpty" | "photoTooLarge" | "photoType";

const IdSchema = z.uuid();

export type AnalyzeCheckResult =
  | {
      ok: true;
      check: PurchaseCheck;
      imageUrl: string | null;
      referencedUrls: Record<string, string>;
      provider: string;
    }
  | { ok: false; error: string };

/** Analyze a candidate garment photo against the user's saved closet + profile, then persist the verdict. */
export async function analyzePurchaseAction(formData: FormData): Promise<AnalyzeCheckResult> {
  const user = await requireUser();
  const [t, locale, profile] = await Promise.all([getActionT(), getActionLocale(), getProfile()]);
  if (!profile) return { ok: false, error: t.actions.profileFirst };

  const parsed = UploadSchema.safeParse(formData.get("image"));
  if (!parsed.success) {
    const key = parsed.error.issues[0]?.message as UploadIssue | undefined;
    return { ok: false, error: key && key in t.actions ? t.actions[key] : t.actions.photoInvalid };
  }
  const image = parsed.data;
  const rawMemo = formData.get("memo");
  const memo = typeof rawMemo === "string" ? rawMemo.trim().slice(0, 500) : "";

  const garments = await listGarments();
  const base64 = Buffer.from(await image.arrayBuffer()).toString("base64");

  const provider = getAIProvider();
  let analysis;
  try {
    analysis = await provider.analyzePurchase({
      image: { mimeType: image.type || "image/jpeg", base64 },
      memo: memo || undefined,
      profile: toProfileSnapshot(profile),
      closet: toClosetSnapshot(garments),
      overlay: profile.matrixOverlay,
      locale,
    });
  } catch (err) {
    console.error("[analyzePurchaseAction] ai", err);
    if (err instanceof AIError && err.code in t.labelErrors) {
      return { ok: false, error: t.labelErrors[err.code] };
    }
    return { ok: false, error: t.check.analysisFailed };
  }

  const supabase = await createClient();
  const id = crypto.randomUUID();
  const imagePath = checkImagePath(user.id, id);
  const upload = await supabase.storage.from(GARMENT_BUCKET).upload(imagePath, image, { contentType: image.type });
  if (upload.error) {
    console.error("[analyzePurchaseAction] upload", upload.error.message);
    return { ok: false, error: t.actions.uploadFailed };
  }

  const { data, error } = await supabase
    .from("purchase_checks")
    .insert(purchaseCheckToRow({ id, userId: user.id, imagePath }, analysis))
    .select("*")
    .single();
  if (error || !data) {
    console.error("[analyzePurchaseAction] insert", error?.message);
    await supabase.storage.from(GARMENT_BUCKET).remove([imagePath]);
    return { ok: false, error: t.actions.checkSaveFailed };
  }

  const check = purchaseCheckFromRow(data as PurchaseCheckRow);
  const referencedIds = new Set<string>();
  for (const o of check.analysis.overlaps) referencedIds.add(o.garmentId);
  for (const p of check.analysis.outfitPairings) {
    for (const gid of p.garmentIds) referencedIds.add(gid);
  }
  const referencedGarments = garments.filter((g) => referencedIds.has(g.id));
  const urls = await signImageUrls([check.imagePath, ...referencedGarments.map((g) => g.imagePath)]);
  const referencedUrls: Record<string, string> = {};
  for (const g of referencedGarments) {
    const signed = urls[g.imagePath];
    if (signed) referencedUrls[g.id] = signed;
  }
  revalidatePath("/[lang]/check", "page");
  return {
    ok: true,
    check,
    imageUrl: urls[check.imagePath] ?? null,
    referencedUrls,
    provider: provider.name,
  };
}

export async function setCheckActionAction(
  id: string,
  action: FinalAction,
): Promise<{ ok: true; finalAction: FinalAction } | { ok: false; error: string }> {
  await requireUser();
  const t = await getActionT();
  const checkId = IdSchema.safeParse(id);
  const parsedAction = FinalActionSchema.safeParse(action);
  if (!checkId.success || !parsedAction.success) return { ok: false, error: t.actions.checkUpdateFailed };

  const supabase = await createClient();
  const { error } = await supabase
    .from("purchase_checks")
    .update({ final_action: parsedAction.data })
    .eq("id", checkId.data);
  if (error) {
    console.error("[setCheckActionAction]", error.message);
    return { ok: false, error: t.actions.checkUpdateFailed };
  }
  revalidatePath("/[lang]/check", "page");
  return { ok: true, finalAction: parsedAction.data };
}

export async function deleteCheckAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireUser();
  const t = await getActionT();
  const checkId = IdSchema.safeParse(id);
  if (!checkId.success) return { ok: false, error: t.actions.checkDeleteFailed };

  const check = await getPurchaseCheck(checkId.data);
  if (!check) return { ok: true };

  const supabase = await createClient();
  const { error } = await supabase.from("purchase_checks").delete().eq("id", check.id);
  if (error) {
    console.error("[deleteCheckAction]", error.message);
    return { ok: false, error: t.actions.checkDeleteFailed };
  }
  await supabase.storage.from(GARMENT_BUCKET).remove([check.imagePath]);
  revalidatePath("/[lang]/check", "page");
  return { ok: true };
}

/** Promote a checked item straight into the user's closet (copies its photo so deleting the check stays safe). */
export async function saveCheckToClosetAction(id: string): Promise<{ ok: false; error: string }> {
  const user = await requireUser();
  const t = await getActionT();
  const checkId = IdSchema.safeParse(id);
  if (!checkId.success) return { ok: false, error: t.actions.checkNotFound };

  const check = await getPurchaseCheck(checkId.data);
  if (!check) return { ok: false, error: t.actions.checkNotFound };

  const supabase = await createClient();
  const garmentId = crypto.randomUUID();
  const newPath = garmentImagePath(user.id, garmentId);

  const copied = await supabase.storage.from(GARMENT_BUCKET).copy(check.imagePath, newPath);
  if (copied.error) {
    // Fallback: download and re-upload if server-side copy fails.
    const downloaded = await supabase.storage.from(GARMENT_BUCKET).download(check.imagePath);
    if (downloaded.error) {
      console.error("[saveCheckToClosetAction] copy/download", copied.error.message, downloaded.error.message);
      return { ok: false, error: t.actions.garmentSaveFailed };
    }
    const uploaded = await supabase.storage
      .from(GARMENT_BUCKET)
      .upload(newPath, downloaded.data, { contentType: downloaded.data.type || "image/jpeg" });
    if (uploaded.error) {
      console.error("[saveCheckToClosetAction] upload", uploaded.error.message);
      return { ok: false, error: t.actions.garmentSaveFailed };
    }
  }

  const { error } = await supabase
    .from("garments")
    .insert(garmentToRow({ id: garmentId, userId: user.id, imagePath: newPath }, check.analysis.candidate, null));
  if (error) {
    console.error("[saveCheckToClosetAction] insert", error.message);
    await supabase.storage.from(GARMENT_BUCKET).remove([newPath]);
    return { ok: false, error: t.actions.garmentSaveFailed };
  }

  await supabase.from("purchase_checks").update({ final_action: "bought" }).eq("id", check.id);
  revalidatePath("/[lang]/check", "page");
  revalidatePath("/[lang]/closet", "page");
  revalidatePath("/[lang]/gaps", "page");
  redirect(`/closet/${garmentId}`);
}
