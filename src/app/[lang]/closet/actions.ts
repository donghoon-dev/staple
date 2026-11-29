"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { GarmentLabelSchema, type Garment } from "@/domain/schemas";
import { getActionT } from "@/i18n/action-locale";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth";
import { GARMENT_BUCKET, getGarment } from "@/server/data";
import { garmentFromRow, garmentUpdateToRow, type GarmentRow } from "@/server/rows";

const IdSchema = z.uuid();

/** Update a saved garment's tags and note (RLS limits this to the owner). */
export async function updateGarmentAction(
  id: string,
  labelJson: string,
  memo: string,
): Promise<{ ok: true; garment: Garment } | { ok: false; error: string }> {
  await requireUser();
  const t = await getActionT();
  const garmentId = IdSchema.safeParse(id);
  if (!garmentId.success) return { ok: false, error: t.actions.garmentUpdateFailed };

  let label;
  try {
    label = GarmentLabelSchema.parse(JSON.parse(labelJson));
  } catch {
    return { ok: false, error: t.actions.invalidTags };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("garments")
    .update(garmentUpdateToRow(label, memo))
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
  redirect("/closet");
}
