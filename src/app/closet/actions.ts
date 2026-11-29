"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth";
import { GARMENT_BUCKET, getGarment } from "@/server/data";

/** Permanently delete a garment and its photo (RLS limits this to the owner). */
export async function deleteGarmentAction(formData: FormData) {
  await requireUser();
  const id = z.uuid().parse(formData.get("id"));
  const garment = await getGarment(id);
  if (!garment) redirect("/closet");

  const supabase = await createClient();
  const { error } = await supabase.from("garments").delete().eq("id", id);
  if (error) throw new Error(`delete garment: ${error.message}`);
  const removed = await supabase.storage.from(GARMENT_BUCKET).remove([garment.imagePath]);
  if (removed.error) console.error("[deleteGarmentAction] storage", removed.error.message);
  redirect("/closet");
}
