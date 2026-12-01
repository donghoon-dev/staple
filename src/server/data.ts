import "server-only";
import { cache } from "react";
import type { Garment, Outfit, Profile, PurchaseCheck } from "@/domain/schemas";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "./auth";
import {
  draftFromRow,
  garmentFromRow,
  outfitFromRow,
  profileFromRow,
  purchaseCheckFromRow,
  type DraftRow,
  type GarmentDraft,
  type GarmentRow,
  type OutfitRow,
  type ProfileRow,
  type PurchaseCheckRow,
} from "./rows";

export const GARMENT_BUCKET = "garments";
const SIGNED_URL_TTL_S = 60 * 60;

/** Signed-in user's profile, or null before onboarding. RLS limits rows to the owner. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle();
  if (error) throw new Error(`profiles: ${error.message}`);
  return data ? profileFromRow(data as ProfileRow) : null;
});

/** Active (non-archived) garments, newest first. */
export const listGarments = cache(async (): Promise<Garment[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("garments")
    .select("*")
    .is("archived_at", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`garments: ${error.message}`);
  return (data as GarmentRow[]).map(garmentFromRow);
});

/** Archived garments, most recently archived first. */
export const listArchivedGarments = cache(async (): Promise<Garment[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("garments")
    .select("*")
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false });
  if (error) throw new Error(`garments(archived): ${error.message}`);
  return (data as GarmentRow[]).map(garmentFromRow);
});

export async function getGarment(id: string): Promise<Garment | null> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("garments").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`garments: ${error.message}`);
  return data ? garmentFromRow(data as GarmentRow) : null;
}

/** Drafts waiting for labeling or review, oldest first (upload order). */
export const listDrafts = cache(async (): Promise<GarmentDraft[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("garment_drafts").select("*").order("created_at");
  if (error) throw new Error(`garment_drafts: ${error.message}`);
  return (data as DraftRow[]).map(draftFromRow);
});

export async function getDraft(id: string): Promise<GarmentDraft | null> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("garment_drafts").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`garment_drafts: ${error.message}`);
  return data ? draftFromRow(data as DraftRow) : null;
}

/** Recent Buy-or-Pass checks, newest first. */
export const listPurchaseChecks = cache(async (limit = 10): Promise<PurchaseCheck[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("purchase_checks")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`purchase_checks: ${error.message}`);
  return (data as PurchaseCheckRow[]).map(purchaseCheckFromRow);
});

export async function getPurchaseCheck(id: string): Promise<PurchaseCheck | null> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("purchase_checks").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`purchase_checks: ${error.message}`);
  return data ? purchaseCheckFromRow(data as PurchaseCheckRow) : null;
}

/** Saved outfits, newest first. */
export const listOutfits = cache(async (): Promise<Outfit[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("outfits")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`outfits: ${error.message}`);
  return (data as OutfitRow[]).map(outfitFromRow);
});

/** Saved outfits that include a specific garment, newest first. */
export const listOutfitsForGarment = cache(async (garmentId: string): Promise<Outfit[]> => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("outfits")
    .select("*")
    .contains("garment_ids", [garmentId])
    .order("created_at", { ascending: false });
  if (error) throw new Error(`outfits(garment): ${error.message}`);
  return (data as OutfitRow[]).map(outfitFromRow);
});

/** Short-lived URLs for private photos, keyed by image path. */
export async function signImageUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(GARMENT_BUCKET).createSignedUrls(paths, SIGNED_URL_TTL_S);
  if (error) throw new Error(`storage: ${error.message}`);
  const out: Record<string, string> = {};
  for (const item of data) if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
  return out;
}
