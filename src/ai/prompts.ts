/**
 * Prompt builders shared by every adapter. Philosophy (AGENTS.md §2): essentials first,
 * prevent duplicates, match fabric/silhouette to the body, trends only if they blend in.
 */
import type { Season } from "@/data/essentials-matrix";
import type { RecommendationReasonTag } from "@/domain/gaps";
import {
  findEffectiveSlot,
  resolveAllMatrixSlots,
  resolveEffectiveMatrix,
} from "@/domain/matrix";
import type { Gender, MatrixOverlay, OutfitOccasion, SlotId } from "@/domain/schemas";
import type { Locale } from "@/i18n/locales";
import type { ClosetSnapshot, ProfileSnapshot } from "./snapshot";

/** One line per active slot: `ID | tier | category | item | colors | fabric`. */
export function matrixDigest(gender: Gender, overlay?: MatrixOverlay): string {
  return resolveEffectiveMatrix(gender, overlay)
    .map((s) => {
      const colors = [...s.colors, ...s.altColors.map((c) => `(${c})`)].join("/");
      const tag = s.isCustom ? " [custom]" : s.promoted ? " [promoted]" : "";
      return `${s.id} | T${s.tier}${tag} | ${s.category} | ${s.item} | ${colors} | ${s.fabric}`;
    })
    .join("\n");
}

const SYSTEM_CORE = `You are Staple, a wardrobe director whose philosophy is: "Individuality is something you layer on only after mastering the fundamentals."
Be precise and conservative. Describe only what is visible; when unsure, pick the most likely value and lower "confidence".
Colors: lowercase plain names (navy, charcoal, ecru, olive, heather grey). tone: light_neutral (white/ecru/beige/light grey), dark_neutral (black/navy/charcoal/dark brown), warm (red/orange/yellow/camel-rust), cool (blue/green/purple non-navy).
weightLevel: perceived fabric weight for apparel (light = summer linen/thin tee, mid = oxford/chino/fine knit, heavy = melton/down/chunky knit). MUST be null for footwear and accessories.
fit: garment silhouette for apparel (slim, regular, relaxed, wide). MUST be null for footwear and accessories.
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

function recommendationLanguageRule(locale: Locale): string {
  if (locale !== "ko") return "";
  return `
Language: write "summary", and for each item write "headline", "whyNow", "fitSpec", "fabricSpec", "colorSpec", "checkHint", and every outfit pairing "description" in natural, practical Korean (concise and specific, like a personal wardrobe director). Keep slotId and garment UUIDs unchanged.`;
}

function matrixProposalLanguageRule(locale: Locale): string {
  if (locale !== "ko") return "";
  return `
Language: write "summary", every "reason", and for each addCustom slot write "item", "fabric", and "tip" in natural, concise Korean. Keep all slotId values, categories, seasons, and addCustom "colors" in lowercase English.`;
}

export function labelGarmentPrompt(
  gender: Gender,
  memo?: string,
  locale: Locale = "en",
  overlay?: MatrixOverlay,
): { system: string; user: string } {
  const system = `${SYSTEM_CORE}

Task: label ONE garment from a photo as structured JSON.
essentialSlotId: the ID from the owner's Essentials Matrix below whose item AND category clearly match this garment (color may differ). If none match, use null. Never invent IDs.

Essentials Matrix (${gender}):
${matrixDigest(gender, overlay)}${labelLanguageRule(locale)}`;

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
  overlay?: MatrixOverlay;
  locale?: Locale;
}): { system: string; user: string } {
  const { profile, closet, overlay, locale = "en" } = input;
  const system = `${SYSTEM_CORE}

Task: decide "Buy or Pass" for a candidate garment in the photo, judged against the owner's existing closet, personal essentials matrix, and body profile. Priorities, in order:
1. Does it fill a missing timeless essential (matrix below)?
2. Is it a duplicate or low-versatility purchase? (Same slot + same color family as an owned item = duplicate, except plain base tees ${profile.gender === "male" ? "M-TOP-01" : "W-TOP-01"}.)
3. Do fabric weight, drape and silhouette suit the owner's height, weight, body traits, lifestyle, and avoid notes?
4. Trends only count in its favor if they blend effortlessly with existing staples.
verdict: strong_buy | conditional_buy (state the condition in verdictReason) | pass.
overlaps / outfitPairings must reference garment "id" values from the closet JSON only (empty arrays if the closet is empty). Suggest 2-3 concrete outfit pairings when compatible closet items exist (at most 3).

Essentials Matrix (${profile.gender}):
${matrixDigest(profile.gender, overlay)}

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

export function recommendEssentialsPrompt(input: {
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  season: Season;
  overlay?: MatrixOverlay;
  candidates: {
    slotId: SlotId;
    reasons: RecommendationReasonTag[];
    compatibleOwnedCount: number;
  }[];
  locale?: Locale;
}): { system: string; user: string } {
  const { profile, closet, season, overlay, candidates, locale = "en" } = input;
  const candidateLines = candidates
    .map((c, idx) => {
      const slot = findEffectiveSlot(c.slotId, profile.gender, overlay);
      if (!slot) return `${idx + 1}. ${c.slotId} | signals: ${c.reasons.join(", ")}`;
      const colors = [...slot.colors, ...slot.altColors.map((x) => `(${x})`)].join("/");
      const customNote = slot.isCustom ? " [personal custom slot]" : slot.promoted ? " [promoted to T1]" : "";
      return `${idx + 1}. ${slot.id} | T${slot.tier}${customNote} | ${slot.category} | ${slot.item} | colors: ${colors} | fabric: ${slot.fabric} | seasons: ${slot.seasonLabel} | signals: ${c.reasons.join(", ")} (compatible owned: ${c.compatibleOwnedCount})`;
    })
    .join("\n");

  const system = `${SYSTEM_CORE}

Task: act as the owner's wardrobe director and turn the top prioritized missing essentials below into concrete, body-tailored shopping specs and real-closet outfit pairings for ${season}.
Rules:
1. Return ONE item per candidate slot below, in the exact same priority order, using ONLY the listed slotId values.
2. Tailor "fitSpec", "fabricSpec", and "colorSpec" specifically to the owner's height, weight, bodyTraits, lifestyle, temperature sensitivity, avoidNotes, and existing closet color balance. Never recommend fabrics, fits, or colors the owner explicitly avoids.
3. "checkHint" must be a crisp, single-line shopping spec (e.g. "Charcoal wool-blend balmacaan coat, 80%+ wool, relaxed shoulder, knee-length") that the owner can bring straight into Buy or Pass.
4. "outfitPairings": suggest 2–3 concrete outfits per slot using ONLY garment "id" values from the Closet JSON below (use an empty array if the closet has no compatible items). Never invent garment IDs.
5. Keep every field crisp and actionable — no fluff or generic fashion cliches.

Prioritized Missing Slots (${profile.gender}, season: ${season}):
${candidateLines}

Owner profile JSON:
${JSON.stringify(profile)}

Closet JSON (${closet.length} active items):
${JSON.stringify(closet)}${recommendationLanguageRule(locale)}`;

  const user = `Generate tailored specs and closet pairings for these ${candidates.length} prioritized missing essentials for ${season}.`;
  return { system, user };
}

export function proposeMatrixOverlayPrompt(input: {
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  overlay?: MatrixOverlay;
  request: string;
  locale?: Locale;
}): { system: string; user: string } {
  const { profile, closet, overlay, request, locale = "en" } = input;
  const allSlots = resolveAllMatrixSlots(profile.gender, overlay);
  const standardLines = allSlots
    .filter((s) => !s.isCustom)
    .map((s) => {
      const state = s.hidden ? "HIDDEN" : s.promoted ? "PROMOTED->T1" : `T${s.tier}`;
      return `${s.id} | ${state} | ${s.category} | ${s.item} | ${s.seasonLabel}`;
    })
    .join("\n");
  const customLines = allSlots
    .filter((s) => s.isCustom)
    .map((s) => `${s.id} | T${s.tier} | ${s.category} | ${s.item} | ${s.colors.join("/")} | ${s.fabric}`)
    .join("\n");

  const system = `${SYSTEM_CORE}

Task: help the owner customize their personal Essentials Matrix by proposing a conservative, structured diff overlay (hide, promote, addCustom) based on their request, body profile, lifestyle, and current closet.
Rules:
1. Keep fundamentals intact ("master fundamentals before individuality"): only propose changes that clearly serve the owner's lifestyle and request. Returning empty arrays for untouched sections is encouraged.
2. "hide": ONLY standard slot IDs currently NOT marked HIDDEN that genuinely do not fit the owner's life/request.
3. "promote": ONLY standard slot IDs currently marked T2 (not HIDDEN and not already PROMOTED->T1) that deserve Tier 1 priority for the owner.
4. "addCustom": ONLY genuinely missing personal staples not already covered by an existing standard or custom slot (at most 3–5). Use lowercase English color names in "colors".
5. Never invent standard slot IDs. Keep every reason specific and concise (one sentence).

Standard Essentials Matrix (${profile.gender}):
${standardLines}

Existing Personal Custom Slots:
${customLines || "(none)"}

Owner profile JSON:
${JSON.stringify(profile)}

Closet JSON (${closet.length} active items):
${JSON.stringify(closet)}${matrixProposalLanguageRule(locale)}`;

  const user = `Owner's customization request: "${request.trim()}"`;
  return { system, user };
}

function outfitLanguageRule(locale: Locale = "en"): string {
  if (locale !== "ko") return "";
  return `\nOutput language: Korean. Write summary, each outfit's name, reason, stylingTip, and missingHint in natural, calm editorial Korean (concise and polite, no emojis). Keep occasion, seasons, and garmentIds as exact English enums / UUIDs from the closet JSON.`;
}

export function suggestOutfitsPrompt(params: {
  profile: ProfileSnapshot;
  closet: ClosetSnapshot;
  season: Season;
  occasion: OutfitOccasion;
  anchorGarmentId?: string;
  locale?: Locale;
}) {
  const { profile, closet, season, occasion, anchorGarmentId, locale } = params;
  const anchorItem = anchorGarmentId ? closet.find((g) => g.id === anchorGarmentId) : undefined;
  const anchorRule = anchorItem
    ? `\nAnchor garment requirement: EVERY outfit MUST include garment ID "${anchorItem.id}" (${anchorItem.title}). Build distinct combinations around it.`
    : "";

  const system = `${SYSTEM_CORE}

Task: assemble 2 to 3 complete, wearable outfit combinations using ONLY real garments from the owner's closet JSON for the requested season (${season}) and occasion (${occasion}).
Rules:
1. Reference ONLY exact UUIDs present in the closet JSON inside "garmentIds". Never invent IDs or repeat the same ID within an outfit.
2. Each outfit must be coherent in silhouette, color harmony, fabric weight, and seasonality:
   - Aim for top + bottom (or skirt/dress) + footwear when available, plus outerwear for cooler seasons and optional accessories.
   - Do not combine two items that conflict in the same body slot unless intentional layering (e.g. shirt + knit/outerwear).
3. Tailor proportion advice in "reason" and "stylingTip" to the owner's height, weight, body traits, lifestyle, and avoid notes.
4. Keep each outfit distinct (vary tops, bottoms, outerwear, or color mood).
5. "missingHint": optional 1-sentence note ONLY if the closet clearly lacks a staple that would elevate the look (otherwise null).${anchorRule}

Owner profile JSON:
${JSON.stringify(profile)}

Closet JSON (${closet.length} active items):
${JSON.stringify(closet)}${outfitLanguageRule(locale)}`;

  const user = anchorItem
    ? `Suggest ${season} ${occasion} outfits built around "${anchorItem.title}" (${anchorItem.id}).`
    : `Suggest ${season} ${occasion} outfits from my closet.`;
  return { system, user };
}
