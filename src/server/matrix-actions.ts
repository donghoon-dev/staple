"use server";

import { revalidatePath } from "next/cache";
import { AIError, getAIProvider } from "@/ai";
import { toClosetSnapshot, toProfileSnapshot } from "@/ai/snapshot";
import { normalizeMatrixOverlay } from "@/domain/matrix";
import {
  MatrixOverlaySchema,
  type MatrixOverlay,
  type MatrixProposal,
} from "@/domain/schemas";
import { getActionLocale, getActionT } from "@/i18n/action-locale";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "./auth";
import { getProfile, listGarments } from "./data";
import { matrixOverlayToRowPatch } from "./rows";

export type SaveMatrixOverlayResult =
  | { ok: true; overlay: MatrixOverlay }
  | { ok: false; error: string };

/** Persist the signed-in user's personal essentials matrix overlay (`profiles.matrix_overlay`). */
export async function saveMatrixOverlayAction(
  overlay: MatrixOverlay,
): Promise<SaveMatrixOverlayResult> {
  const user = await requireUser();
  const [t, profile] = await Promise.all([getActionT(), getProfile()]);
  if (!profile) return { ok: false, error: t.actions.profileFirst };

  const parsed = MatrixOverlaySchema.safeParse(overlay);
  if (!parsed.success) {
    return { ok: false, error: t.actions.matrixSaveFailed };
  }

  const normalized = normalizeMatrixOverlay(parsed.data);
  const patch = matrixOverlayToRowPatch(normalized, new Date());

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(patch).eq("user_id", user.id);
  if (error) {
    console.error("[saveMatrixOverlayAction]", error.message);
    return { ok: false, error: t.actions.matrixSaveFailed };
  }

  revalidatePath("/[lang]/gaps", "page");
  revalidatePath("/[lang]/check", "page");
  revalidatePath("/[lang]/closet", "page");
  revalidatePath("/[lang]/closet/[id]", "page");
  return { ok: true, overlay: normalized };
}

export type ProposeMatrixResult =
  | { ok: true; proposal: MatrixProposal; provider: string }
  | { ok: false; error: string };

/** Ask the AI director for a structured diff proposal (`hide`, `promote`, `addCustom`) from a short user request. */
export async function proposeMatrixOverlayAction(rawRequest: string): Promise<ProposeMatrixResult> {
  await requireUser();
  const [t, locale, profile, garments] = await Promise.all([
    getActionT(),
    getActionLocale(),
    getProfile(),
    listGarments(),
  ]);
  if (!profile) return { ok: false, error: t.actions.profileFirst };

  const request = rawRequest.trim().slice(0, 600);
  if (!request) return { ok: false, error: t.gaps.matrixRequestEmpty };

  const provider = getAIProvider();
  try {
    const proposal = await provider.proposeMatrixOverlay({
      profile: toProfileSnapshot(profile),
      closet: toClosetSnapshot(garments),
      overlay: profile.matrixOverlay,
      request,
      locale,
    });
    return { ok: true, proposal, provider: provider.name };
  } catch (err) {
    console.error("[proposeMatrixOverlayAction] ai", err);
    if (err instanceof AIError && err.code in t.labelErrors) {
      return { ok: false, error: t.labelErrors[err.code] };
    }
    return { ok: false, error: t.gaps.matrixProposeFailed };
  }
}
