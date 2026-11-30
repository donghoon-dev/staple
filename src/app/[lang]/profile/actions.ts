"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ProfileInputSchema } from "@/domain/schemas";
import { getActionT } from "@/i18n/action-locale";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth";
import { profileToRow } from "@/server/rows";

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
