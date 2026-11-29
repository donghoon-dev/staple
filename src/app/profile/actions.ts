"use server";

import { redirect } from "next/navigation";
import { ProfileInputSchema } from "@/domain/schemas";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/server/auth";
import { profileToRow } from "@/server/rows";

export type SaveProfileState = { ok: boolean; message: string } | null;

const opt = (v: FormDataEntryValue | null) => (typeof v === "string" && v !== "" ? v : undefined);

export async function saveProfileAction(_prev: SaveProfileState, fd: FormData): Promise<SaveProfileState> {
  const user = await requireUser();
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
    return { ok: false, message: `Check ${issue?.path.join(".") || "the form"}: ${issue?.message ?? "invalid"}` };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .upsert(profileToRow(user.id, parsed.data, new Date()), { onConflict: "user_id" });
  if (error) {
    console.error("[saveProfileAction]", error.message);
    return { ok: false, message: "Couldn't save your profile. Try again." };
  }

  const next = fd.get("next");
  if (typeof next === "string" && next.startsWith("/") && !next.startsWith("//")) redirect(next);
  return { ok: true, message: "Profile saved." };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}
