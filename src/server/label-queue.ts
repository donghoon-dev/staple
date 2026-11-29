import "server-only";
/**
 * Background labeling worker (ADR 0011). Runs inside `after()` with the requesting user's
 * Supabase client, so every read/write stays under RLS. Claims drafts one at a time through
 * `claim_garment_draft()` (max 2 labeling per user) until the queue is empty or time runs out.
 */
import { AIError, getAIProvider } from "@/ai";
import type { Gender, MatrixOverlay } from "@/domain/schemas";
import type { Locale } from "@/i18n/locales";
import type { createClient } from "@/lib/supabase/server";
import { GARMENT_BUCKET } from "./data";
import type { DraftRow } from "./rows";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const MAX_ACTIVE_LABELING = 2;
const MAX_ATTEMPTS = 3;
/** Stay well under the route's 300s maxDuration. */
const TIME_BUDGET_MS = 240_000;

export async function processLabelQueue(
  supabase: Supabase,
  gender: Gender,
  locale: Locale,
  overlay?: MatrixOverlay,
): Promise<void> {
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
    await labelOne(supabase, draft, gender, locale, overlay);
  }
}

async function labelOne(
  supabase: Supabase,
  draft: DraftRow,
  gender: Gender,
  locale: Locale,
  overlay?: MatrixOverlay,
) {
  try {
    const file = await supabase.storage.from(GARMENT_BUCKET).download(draft.image_path);
    if (file.error) throw new AIError("invalid_input", `photo download: ${file.error.message}`);
    const base64 = Buffer.from(await file.data.arrayBuffer()).toString("base64");

    const provider = getAIProvider();
    const label = await provider.labelGarment({
      image: { mimeType: file.data.type || "image/jpeg", base64 },
      memo: draft.memo ?? undefined,
      gender,
      overlay,
      locale,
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
      error: errorCode(err),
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

/** Stored in `garment_drafts.error` and translated at display time (ADR 0012, `labelErrors`). */
function errorCode(err: unknown): string {
  return err instanceof AIError ? err.code : "unknown";
}
