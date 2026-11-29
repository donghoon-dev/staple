"use server";

import { z } from "zod";
import { AIError, getAIProvider } from "@/ai";
import { GenderSchema, type GarmentLabel } from "@/domain/schemas";
import { AI_IMAGE_MAX_BYTES } from "@/lib/downscale-image";

export type LabelGarmentResult =
  | { ok: true; label: GarmentLabel; provider: string }
  | { ok: false; error: string };

const InputSchema = z.object({
  image: z
    .instanceof(File)
    .refine((f) => f.size > 0, "Add a photo first.")
    .refine((f) => f.size <= AI_IMAGE_MAX_BYTES, "Photo is too large.")
    .refine((f) => f.type.startsWith("image/"), "That file isn't an image."),
  memo: z.string().max(1000).optional(),
  gender: GenderSchema,
});

/** F2 · Auto-label a garment photo. Nothing is persisted until Step 4 (Supabase). */
export async function labelGarmentAction(formData: FormData): Promise<LabelGarmentResult> {
  // TODO(Step 4): require an authenticated user and read gender from their profile.
  const parsed = InputSchema.safeParse({
    image: formData.get("image"),
    memo: (formData.get("memo") as string | null) || undefined,
    gender: formData.get("gender"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }
  const { image, memo, gender } = parsed.data;

  try {
    const provider = getAIProvider();
    const base64 = Buffer.from(await image.arrayBuffer()).toString("base64");
    const label = await provider.labelGarment({
      image: { mimeType: image.type, base64 },
      memo,
      gender,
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
