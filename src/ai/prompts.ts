/**
 * Prompt builders shared by every adapter. Philosophy (AGENTS.md §2): essentials first,
 * prevent duplicates, match fabric/silhouette to the body, trends only if they blend in.
 */
import { getSlotsFor } from "@/data/essentials-matrix";
import type { Gender } from "@/domain/schemas";
import type { Locale } from "@/i18n/locales";
import type { ClosetSnapshot, ProfileSnapshot } from "./snapshot";

/** One line per slot: `ID | tier | category | item | colors | fabric`. */
export function matrixDigest(gender: Gender): string {
  return getSlotsFor(gender)
    .map((s) => {
      const colors = [...s.colors, ...s.altColors.map((c) => `(${c})`)].join("/");
      return `${s.id} | T${s.tier} | ${s.category} | ${s.item} | ${colors} | ${s.fabric}`;
    })
    .join("\n");
}

const SYSTEM_CORE = `You are Staple, a wardrobe director whose philosophy is: "Individuality is something you layer on only after mastering the fundamentals."
Be precise and conservative. Describe only what is visible; when unsure, pick the most likely value and lower "confidence".
Colors: lowercase plain names (navy, charcoal, ecru, olive, heather grey). tone: light_neutral (white/ecru/beige/light grey), dark_neutral (black/navy/charcoal/dark brown), warm (red/orange/yellow/camel-rust), cool (blue/green/purple non-navy).
weightLevel: perceived fabric weight (light = summer linen/thin tee, mid = oxford/chino/fine knit, heavy = melton/down/chunky knit).
role: staple = timeless essential, sub_staple = versatile but more specific, accent = statement/trend piece.`;

/** Human-readable fields follow the UI language; enums and colors stay English (matching, ADR 0012). */
function labelLanguageRule(locale: Locale): string {
  if (locale !== "ko") return "";
  return `
Language: write "title", "categoryMinor" and "material" in natural Korean (e.g. "네이비 울 싱글 코트", "코트", "울 80% 혼방"). Keep brand names as written on the garment. All enum values and colors stay in lowercase English as specified.`;
}

function purchaseLanguageRule(locale: Locale): string {
  if (locale !== "ko") return "";
  return `
Language: write "verdictReason", "bodyFabricAssessment", each overlap "reason", each outfit pairing "description", and candidate "title", "categoryMinor", and "material" in natural, concise Korean. Keep brand names as written on the garment. All enum values, colors, and garment UUIDs stay unchanged as specified.`;
}

export function labelGarmentPrompt(
  gender: Gender,
  memo?: string,
  locale: Locale = "en",
): { system: string; user: string } {
  const system = `${SYSTEM_CORE}

Task: label ONE garment from a photo as structured JSON.
essentialSlotId: the ID from the ${gender === "male" ? "Men's" : "Women's"} Essentials Matrix below whose item AND category clearly match this garment (color may differ). If none match, use null. Never invent IDs.

Essentials Matrix (${gender}):
${matrixDigest(gender)}${labelLanguageRule(locale)}`;

  const note = memo?.trim();
  const user = note
    ? `Label this garment. The owner's note (trust it for facts not visible, e.g. fabric composition): "${note}"`
    : "Label this garment.";
  return { system, user };
}

export function analyzePurchasePrompt(input: {
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  memo?: string;
  locale?: Locale;
}): { system: string; user: string } {
  const { profile, closet, locale = "en" } = input;
  const system = `${SYSTEM_CORE}

Task: decide "Buy or Pass" for a candidate garment in the photo, judged against the owner's existing closet and body profile. Priorities, in order:
1. Does it fill a missing timeless essential (matrix below)?
2. Is it a duplicate or low-versatility purchase? (Same slot + same color family as an owned item = duplicate, except plain base tees ${profile.gender === "male" ? "M-TOP-01" : "W-TOP-01"}.)
3. Do fabric weight, drape and silhouette suit the owner's height, weight, body traits, lifestyle, and avoid notes?
4. Trends only count in its favor if they blend effortlessly with existing staples.
verdict: strong_buy | conditional_buy (state the condition in verdictReason) | pass.
overlaps / outfitPairings must reference garment "id" values from the closet JSON only (empty arrays if the closet is empty). Suggest 2-3 concrete outfit pairings when compatible closet items exist (at most 3).

Essentials Matrix (${profile.gender}):
${matrixDigest(profile.gender)}

Owner profile JSON:
${JSON.stringify(profile)}

Closet JSON (${closet.length} active items):
${JSON.stringify(closet)}${purchaseLanguageRule(locale)}`;

  const note = input.memo?.trim();
  const user = note
    ? `Should I buy this? My note (trust it for facts not visible, e.g. price or fabric blend): "${note}"`
    : "Should I buy this?";
  return { system, user };
}
