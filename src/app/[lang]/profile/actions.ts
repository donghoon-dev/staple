"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ProfileInputSchema } from "@/domain/schemas";
import { getActionT } from "@/i18n/action-locale";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth";
import { GARMENT_BUCKET } from "@/server/data";
import { profileToRow } from "@/server/rows";
import { collectStoragePaths, removeStoragePaths } from "@/server/storage-cleanup";

export type SaveProfileState = { ok: boolean; message: string } | null;

const opt = (v: FormDataEntryValue | null) => (typeof v === "string" && v !== "" ? v : undefined);

export async function saveProfileAction(_prev: SaveProfileState, fd: FormData): Promise<SaveProfileState> {
  const user = await requireUser();
  const t = await getActionT();
  const parsed = ProfileInputSchema.safeParse({
    gender: fd.get("gender"),
    heightCm: Number(fd.get("heightCm")),
    weightKg: Number(fd.get("weightKg")),
    bodyTraits: {
      shoulders: opt(fd.get("shoulders")),
      lowerBody: opt(fd.get("lowerBody")),
      neck: opt(fd.get("neck")),
      temperature: opt(fd.get("temperature")),
      notes: opt(fd.get("traitNotes")),
    },
    lifestyle: fd.get("lifestyle"),
    avoidNotes: (fd.get("avoidNotes") as string | null) ?? "",
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: t.actions.profileInvalid(issue?.path.join(".") || "form", issue?.message ?? "invalid") };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .upsert(profileToRow(user.id, parsed.data, new Date()), { onConflict: "user_id" });
  if (error) {
    console.error("[saveProfileAction]", error.message);
    return { ok: false, message: t.actions.profileSaveFailed };
  }

  revalidatePath("/[lang]/profile", "page");
  revalidatePath("/[lang]/gaps", "page");
  revalidatePath("/[lang]/check", "page");
  revalidatePath("/[lang]/add", "page");
  revalidatePath("/[lang]/closet", "page");

  const next = fd.get("next");
  if (typeof next === "string" && next.startsWith("/") && !next.startsWith("//")) redirect(next);
  return { ok: true, message: t.actions.profileSaved };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}

/**
 * Permanently delete every private photo under `<user_id>/...` and then delete the caller's
 * `auth.users` account via the `delete_my_account()` SQL RPC (cascades all public tables, ADR 0015).
 */
export async function deleteAccountAction(): Promise<{ ok: false; error: string }> {
  const user = await requireUser();
  const t = await getActionT();
  const supabase = await createClient();

  try {
    const [listedPaths, garmentsRes, draftsRes, checksRes] = await Promise.all([
      collectStoragePaths(
        (prefix, opts) => supabase.storage.from(GARMENT_BUCKET).list(prefix, opts),
        user.id,
      ),
      supabase.from("garments").select("image_path"),
      supabase.from("garment_drafts").select("image_path"),
      supabase.from("purchase_checks").select("image_path"),
    ]);

    const dbPaths = [
      ...(garmentsRes.data ?? []).map((r) => r.image_path),
      ...(draftsRes.data ?? []).map((r) => r.image_path),
      ...(checksRes.data ?? []).map((r) => r.image_path),
    ];

    await removeStoragePaths(
      (paths) => supabase.storage.from(GARMENT_BUCKET).remove(paths),
      [...listedPaths, ...dbPaths],
    );
  } catch (err) {
    console.error("[deleteAccountAction] storage cleanup", err);
    return { ok: false, error: t.actions.accountDeleteFailed };
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("[deleteAccountAction] rpc", error.message);
    return { ok: false, error: t.actions.accountDeleteFailed };
  }

  try {
    await supabase.auth.signOut();
  } catch {
    // Session is already invalidated once the user row is deleted.
  }

  redirect("/sign-in?deleted=1");
}
