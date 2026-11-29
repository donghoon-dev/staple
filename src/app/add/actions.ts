"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { AIError, getAIProvider } from "@/ai";
import { GarmentLabelSchema, type GarmentLabel } from "@/domain/schemas";
import { AI_IMAGE_MAX_BYTES } from "@/lib/downscale-image";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth";
import { GARMENT_BUCKET, getProfile } from "@/server/data";
import { garmentImagePath, garmentToRow } from "@/server/rows";

export type LabelGarmentResult =
  | { ok: true; label: GarmentLabel; provider: string }
  | { ok: false; error: string };

const ImageSchema = z
  .instanceof(File)
  .refine((f) => f.size > 0, "Add a photo first.")
  .refine((f) => f.size <= AI_IMAGE_MAX_BYTES, "Photo is too large.")
  .refine((f) => f.type.startsWith("image/"), "That file isn't an image.");

const LabelInputSchema = z.object({ image: ImageSchema, memo: z.string().max(1000).optional() });

/** F2 · Auto-label a garment photo against the signed-in user's matrix. Nothing is stored. */
export async function labelGarmentAction(formData: FormData): Promise<LabelGarmentResult> {
  await requireUser();
  const profile = await getProfile();
  if (!profile) return { ok: false, error: "Set up your profile first." };

  const parsed = LabelInputSchema.safeParse({
    image: formData.get("image"),
    memo: (formData.get("memo") as string | null) || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const { image, memo } = parsed.data;

  try {
    const provider = getAIProvider();
    const base64 = Buffer.from(await image.arrayBuffer()).toString("base64");
    const label = await provider.labelGarment({
      image: { mimeType: image.type, base64 },
      memo,
      gender: profile.gender,
    });
    return { ok: true, label, provider: provider.name };
  } catch (err) {
    console.error("[labelGarmentAction]", err);
    if (err instanceof AIError) {
      const messages: Record<AIError["code"], string> = {
        config: "AI isn't configured on the server (GEMINI_API_KEY).",
        upstream: "The AI service is unavailable right now. Try again in a moment.",
        invalid_output: "The AI returned an unusable answer. Try again or retake the photo.",
        invalid_input: "That photo couldn't be processed.",
      };
      return { ok: false, error: messages[err.code] };
    }
    return { ok: false, error: "Something went wrong while labeling." };
  }
}

const SaveInputSchema = z.object({
  image: ImageSchema.refine((f) => ["image/jpeg", "image/png", "image/webp"].includes(f.type), "Unsupported photo type."),
  label: z.string().transform((s, ctx) => {
    try {
      return JSON.parse(s) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "Invalid tags." });
      return z.NEVER;
    }
  }).pipe(GarmentLabelSchema),
  memo: z.string().max(1000).optional(),
});

/** Upload the (already downscaled) photo to the private bucket, then insert the garment row. */
export async function saveGarmentAction(formData: FormData): Promise<{ ok: false; error: string }> {
  const user = await requireUser();
  const parsed = SaveInputSchema.safeParse({
    image: formData.get("image"),
    label: formData.get("label"),
    memo: (formData.get("memo") as string | null) || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const { image, label, memo } = parsed.data;

  const supabase = await createClient();
  const id = crypto.randomUUID();
  const imagePath = garmentImagePath(user.id, id);

  const upload = await supabase.storage
    .from(GARMENT_BUCKET)
    .upload(imagePath, image, { contentType: image.type, upsert: false });
  if (upload.error) {
    console.error("[saveGarmentAction] upload", upload.error.message);
    return { ok: false, error: "Couldn't upload the photo. Try again." };
  }

  const { error } = await supabase.from("garments").insert(garmentToRow({ id, userId: user.id, imagePath }, label, memo ?? null));
  if (error) {
    console.error("[saveGarmentAction] insert", error.message);
    await supabase.storage.from(GARMENT_BUCKET).remove([imagePath]);
    return { ok: false, error: "Couldn't save the garment. Try again." };
  }

  redirect("/closet");
}
