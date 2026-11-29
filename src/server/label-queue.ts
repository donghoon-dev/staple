import "server-only";
/**
 * Background labeling worker (ADR 0011). Runs inside `after()` with the requesting user's
 * Supabase client, so every read/write stays under RLS. Claims drafts one at a time through
 * `claim_garment_draft()` (max 2 labeling per user) until the queue is empty or time runs out.
 */
import { AIError, getAIProvider } from "@/ai";
import type { Gender } from "@/domain/schemas";
import type { createClient } from "@/lib/supabase/server";
import { GARMENT_BUCKET } from "./data";
import type { DraftRow } from "./rows";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const MAX_ACTIVE_LABELING = 2;
const MAX_ATTEMPTS = 3;
/** Stay well under the route's 300s maxDuration. */
const TIME_BUDGET_MS = 240_000;

export async function processLabelQueue(supabase: Supabase, gender: Gender): Promise<void> {
  const started = Date.now();
  while (Date.now() - started < TIME_BUDGET_MS) {
    const { data, error } = await supabase.rpc("claim_garment_draft", {
      p_max_active: MAX_ACTIVE_LABELING,
    });
    if (error) {
      console.error("[label-queue] claim", error.message);
      return;
    }
    const draft = (data as DraftRow[] | null)?.[0];
    if (!draft) return;
    await labelOne(supabase, draft, gender);
  }
}

async function labelOne(supabase: Supabase, draft: DraftRow, gender: Gender) {
  try {
    const file = await supabase.storage.from(GARMENT_BUCKET).download(draft.image_path);
    if (file.error) throw new AIError("invalid_input", `photo download: ${file.error.message}`);
    const base64 = Buffer.from(await file.data.arrayBuffer()).toString("base64");

    const provider = getAIProvider();
    const label = await provider.labelGarment({
      image: { mimeType: file.data.type || "image/jpeg", base64 },
      memo: draft.memo ?? undefined,
      gender,
    });
    await update(supabase, draft.id, {
      status: "ready",
      label,
      provider: provider.name,
      error: null,
    });
  } catch (err) {
    console.error("[label-queue] label", draft.id, err);
    const transient = err instanceof AIError && err.code === "upstream";
    if (transient && draft.attempts < MAX_ATTEMPTS) {
      // Back off before the slot is reclaimed so a rate-limited model gets a breather.
      await new Promise((r) => setTimeout(r, 2_000 * draft.attempts));
      await update(supabase, draft.id, { status: "queued" });
      return;
    }
    await update(supabase, draft.id, {
      status: "failed",
      error: userMessage(err),
    });
  }
}

async function update(supabase: Supabase, id: string, patch: Record<string, unknown>) {
  const { error } = await supabase
    .from("garment_drafts")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) console.error("[label-queue] update", id, error.message);
}

function userMessage(err: unknown): string {
  if (err instanceof AIError) {
    const messages: Record<AIError["code"], string> = {
      config: "AI isn't configured on the server.",
      upstream: "The AI service is busy. Try again in a moment.",
      invalid_output: "The AI couldn't read this photo. Try again or add a note.",
      invalid_input: "This photo couldn't be processed.",
    };
    return messages[err.code];
  }
  return "Labeling failed. Try again.";
}
