"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AIError, getAIProvider } from "@/ai";
import { toClosetSnapshot, toProfileSnapshot } from "@/ai/snapshot";
import type { Season } from "@/data/essentials-matrix";
import { canSuggestOutfits, outfitSuggestionStateKey } from "@/domain/outfits";
import {
  OutfitInputSchema,
  OutfitOccasionSchema,
  SeasonSchema,
  type Outfit,
  type OutfitInput,
  type OutfitOccasion,
  type OutfitSuggestionPlan,
} from "@/domain/schemas";
import { getActionLocale, getActionT } from "@/i18n/action-locale";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "./auth";
import { getProfile, listGarments } from "./data";
import { outfitFromRow, outfitToRow, outfitUpdateToRow, type OutfitRow } from "./rows";

const IdSchema = z.uuid();

export type SaveOutfitResult = { ok: true; outfit: Outfit } | { ok: false; error: string };

/** Create a new saved outfit in `public.outfits` (owner-only RLS). */
export async function createOutfitAction(input: OutfitInput): Promise<SaveOutfitResult> {
  const user = await requireUser();
  const t = await getActionT();
  const parsed = OutfitInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t.actions.outfitSaveFailed };

  const garments = await listGarments();
  const ownedIds = new Set(garments.map((g) => g.id));
  const validIds = [...new Set(parsed.data.garmentIds.filter((id) => ownedIds.has(id)))];
  if (validIds.length === 0) return { ok: false, error: t.actions.outfitSaveFailed };

  const supabase = await createClient();
  const id = crypto.randomUUID();
  const row = outfitToRow({ id, userId: user.id }, { ...parsed.data, garmentIds: validIds }, new Date());
  const { data, error } = await supabase.from("outfits").insert(row).select("*").single();
  if (error || !data) {
    console.error("[createOutfitAction]", error?.message);
    return { ok: false, error: t.actions.outfitSaveFailed };
  }

  revalidatePath("/[lang]/closet", "page");
  return { ok: true, outfit: outfitFromRow(data as OutfitRow) };
}

/** Update an existing saved outfit's name, items, seasons, occasion, or memo. */
export async function updateOutfitAction(id: string, input: OutfitInput): Promise<SaveOutfitResult> {
  await requireUser();
  const t = await getActionT();
  const outfitId = IdSchema.safeParse(id);
  const parsed = OutfitInputSchema.safeParse(input);
  if (!outfitId.success || !parsed.success) return { ok: false, error: t.actions.outfitSaveFailed };

  const garments = await listGarments();
  const ownedIds = new Set(garments.map((g) => g.id));
  const validIds = [...new Set(parsed.data.garmentIds.filter((gid) => ownedIds.has(gid)))];
  if (validIds.length === 0) return { ok: false, error: t.actions.outfitSaveFailed };

  const supabase = await createClient();
  const patch = outfitUpdateToRow({ ...parsed.data, garmentIds: validIds }, new Date());
  const { data, error } = await supabase
    .from("outfits")
    .update(patch)
    .eq("id", outfitId.data)
    .select("*")
    .single();
  if (error || !data) {
    console.error("[updateOutfitAction]", error?.message);
    return { ok: false, error: t.actions.outfitSaveFailed };
  }

  revalidatePath("/[lang]/closet", "page");
  return { ok: true, outfit: outfitFromRow(data as OutfitRow) };
}

/** Permanently delete a saved outfit (does not delete any garments). */
export async function deleteOutfitAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireUser();
  const t = await getActionT();
  const outfitId = IdSchema.safeParse(id);
  if (!outfitId.success) return { ok: false, error: t.actions.outfitDeleteFailed };

  const supabase = await createClient();
  const { error } = await supabase.from("outfits").delete().eq("id", outfitId.data);
  if (error) {
    console.error("[deleteOutfitAction]", error.message);
    return { ok: false, error: t.actions.outfitDeleteFailed };
  }

  revalidatePath("/[lang]/closet", "page");
  return { ok: true };
}

export type SuggestOutfitsResult =
  | { ok: true; plan: OutfitSuggestionPlan; stateKey: string; provider: string }
  | { ok: false; error: string };

/** Ask the AI outfit director for 2–3 complete outfit combinations from the user's real closet. */
export async function suggestOutfitsAction(params: {
  season: Season;
  occasion: OutfitOccasion;
  anchorGarmentId?: string | null;
}): Promise<SuggestOutfitsResult> {
  await requireUser();
  const [t, locale, profile, garments] = await Promise.all([
    getActionT(),
    getActionLocale(),
    getProfile(),
    listGarments(),
  ]);
  if (!profile) return { ok: false, error: t.actions.profileFirst };

  const parsedSeason = SeasonSchema.safeParse(params.season);
  const parsedOccasion = OutfitOccasionSchema.safeParse(params.occasion);
  if (!parsedSeason.success || !parsedOccasion.success) {
    return { ok: false, error: t.looks.aiFailed };
  }

  if (!canSuggestOutfits(garments)) {
    return { ok: false, error: t.looks.needMoreGarments };
  }

  const rawAnchor = params.anchorGarmentId ? IdSchema.safeParse(params.anchorGarmentId) : null;
  const anchorGarmentId =
    rawAnchor?.success && garments.some((g) => g.id === rawAnchor.data) ? rawAnchor.data : null;

  const stateKey = outfitSuggestionStateKey({
    profile,
    garments,
    season: parsedSeason.data,
    occasion: parsedOccasion.data,
    anchorGarmentId,
    locale,
  });

  const provider = getAIProvider();
  try {
    const plan = await provider.suggestOutfits({
      profile: toProfileSnapshot(profile),
      closet: toClosetSnapshot(garments),
      season: parsedSeason.data,
      occasion: parsedOccasion.data,
      anchorGarmentId: anchorGarmentId ?? undefined,
      locale,
    });
    return { ok: true, plan, stateKey, provider: provider.name };
  } catch (err) {
    console.error("[suggestOutfitsAction] ai", err);
    if (err instanceof AIError && err.code in t.labelErrors) {
      return { ok: false, error: t.labelErrors[err.code] };
    }
    return { ok: false, error: t.looks.aiFailed };
  }
}
