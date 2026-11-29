/**
 * Personal Essentials Matrix overlay resolution (ADR 0014, v0.7.0).
 *
 * Canonical `M-*` / `W-*` slots stay immutable. Each user's customizations live in a compact
 * JSON overlay (`hide`, `promote`, `custom` slots with collision-safe `U-<6-char>` IDs) that
 * layers cleanly on top of the standard matrix.
 */
import {
  getSlot,
  getSlotsFor,
  isEssentialSlotId,
  SEASONS,
  type EssentialSlot,
  type EssentialSlotId,
  type Gender,
  type Season,
  type SlotCategory,
  type SlotTier,
} from "@/data/essentials-matrix";
import { slotText, type SlotText } from "@/data/essentials-matrix.ko";
import {
  CUSTOM_SLOT_ID_RE,
  type CustomEssentialSlot,
  type MatrixOverlay,
  type MatrixProposal,
  type SlotId,
} from "@/domain/schemas";
import type { Locale } from "@/i18n/locales";

export const EMPTY_MATRIX_OVERLAY: MatrixOverlay = {
  hide: [],
  promote: [],
  custom: [],
};

export const MAX_CUSTOM_SLOTS = 20;

export interface EffectiveSlot {
  id: SlotId;
  gender: Gender;
  tier: SlotTier;
  baseTier: SlotTier;
  category: SlotCategory;
  item: string;
  colors: readonly string[];
  altColors: readonly string[];
  fabric: string;
  seasons: readonly Season[];
  seasonLabel: string;
  tip: string;
  isCustom: boolean;
  promoted: boolean;
  hidden: boolean;
}

const CUSTOM_ID_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function isCustomSlotId(value: string): boolean {
  return CUSTOM_SLOT_ID_RE.test(value);
}

export function isValidSlotId(value: string): value is SlotId {
  return isEssentialSlotId(value) || isCustomSlotId(value);
}

/** Generate a collision-safe short random ID (`U-xxxxxx`) so future preset imports never collide. */
export function generateCustomSlotId(existingIds?: Iterable<string>): string {
  const used = new Set(existingIds ?? []);
  const bytes = new Uint8Array(6);
  for (let attempt = 0; attempt < 32; attempt++) {
    crypto.getRandomValues(bytes);
    let suffix = "";
    for (const b of bytes) {
      suffix += CUSTOM_ID_ALPHABET[b % CUSTOM_ID_ALPHABET.length];
    }
    const candidate = `U-${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
  return `U-${Date.now().toString(36).slice(-8)}`;
}

function formatSeasonLabel(seasons: readonly Season[]): string {
  if (seasons.length === SEASONS.length) return "All Seasons";
  return SEASONS.filter((s) => seasons.includes(s))
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join(", ");
}

function fromStandardSlot(
  slot: EssentialSlot,
  opts: { promoted: boolean; hidden: boolean },
): EffectiveSlot {
  return {
    id: slot.id,
    gender: slot.gender,
    tier: opts.promoted ? 1 : slot.tier,
    baseTier: slot.tier,
    category: slot.category,
    item: slot.item,
    colors: slot.colors,
    altColors: slot.altColors,
    fabric: slot.fabric,
    seasons: slot.seasons,
    seasonLabel: slot.seasonLabel,
    tip: slot.tip,
    isCustom: false,
    promoted: opts.promoted,
    hidden: opts.hidden,
  };
}

function fromCustomSlot(slot: CustomEssentialSlot, gender: Gender): EffectiveSlot {
  const seasons = SEASONS.filter((s) => slot.seasons.includes(s));
  return {
    id: slot.id,
    gender,
    tier: slot.tier,
    baseTier: slot.tier,
    category: slot.category,
    item: slot.item,
    colors: slot.colors,
    altColors: [],
    fabric: slot.fabric,
    seasons: seasons.length > 0 ? seasons : [...SEASONS],
    seasonLabel: formatSeasonLabel(seasons.length > 0 ? seasons : SEASONS),
    tip: slot.tip,
    isCustom: true,
    promoted: false,
    hidden: false,
  };
}

/** Deduplicate and sanitize an overlay: `hide` takes precedence over `promote`, custom IDs stay unique. */
export function normalizeMatrixOverlay(overlay?: Partial<MatrixOverlay> | null): MatrixOverlay {
  if (!overlay) return { hide: [], promote: [], custom: [] };

  const hideSet = new Set<EssentialSlotId>();
  for (const id of overlay.hide ?? []) {
    if (isEssentialSlotId(id)) hideSet.add(id);
  }

  const promoteSet = new Set<EssentialSlotId>();
  for (const id of overlay.promote ?? []) {
    if (isEssentialSlotId(id) && getSlot(id).tier === 2 && !hideSet.has(id)) {
      promoteSet.add(id);
    }
  }

  const customSeen = new Set<string>();
  const custom: CustomEssentialSlot[] = [];
  for (const c of overlay.custom ?? []) {
    if (!isCustomSlotId(c.id) || customSeen.has(c.id)) continue;
    const item = c.item.trim().slice(0, 80);
    const fabric = c.fabric.trim().slice(0, 120);
    const colors = c.colors.map((col) => col.trim().toLowerCase().slice(0, 30)).filter(Boolean).slice(0, 4);
    const seasons = SEASONS.filter((s) => c.seasons.includes(s));
    if (!item || !fabric || colors.length === 0 || seasons.length === 0) continue;
    customSeen.add(c.id);
    custom.push({
      id: c.id,
      tier: c.tier === 2 ? 2 : 1,
      category: c.category,
      item,
      colors,
      fabric,
      seasons,
      tip: c.tip.trim().slice(0, 240),
    });
    if (custom.length >= MAX_CUSTOM_SLOTS) break;
  }

  return {
    hide: [...hideSet],
    promote: [...promoteSet],
    custom,
  };
}

/**
 * Active matrix for a user: standard slots (excluding hidden, with promoted Tier 2 slots lifted to Tier 1)
 * plus the user's custom `U-*` slots, ordered Tier 1 first then Tier 2.
 */
export function resolveEffectiveMatrix(
  gender: Gender,
  overlay?: MatrixOverlay | null,
  tier?: SlotTier,
): EffectiveSlot[] {
  const norm = normalizeMatrixOverlay(overlay);
  const hiddenSet = new Set<string>(norm.hide);
  const promotedSet = new Set<string>(norm.promote);

  const tier1: EffectiveSlot[] = [];
  const tier2: EffectiveSlot[] = [];

  for (const s of getSlotsFor(gender)) {
    if (hiddenSet.has(s.id)) continue;
    const promoted = s.tier === 2 && promotedSet.has(s.id);
    const eff = fromStandardSlot(s, { promoted, hidden: false });
    if (eff.tier === 1) tier1.push(eff);
    else tier2.push(eff);
  }

  for (const c of norm.custom) {
    const eff = fromCustomSlot(c, gender);
    if (eff.tier === 1) tier1.push(eff);
    else tier2.push(eff);
  }

  if (tier === 1) return tier1;
  if (tier === 2) return tier2;
  return [...tier1, ...tier2];
}

/**
 * Full matrix view including hidden standard slots (for the matrix editor and legacy garment labels).
 */
export function resolveAllMatrixSlots(gender: Gender, overlay?: MatrixOverlay | null): EffectiveSlot[] {
  const norm = normalizeMatrixOverlay(overlay);
  const hiddenSet = new Set<string>(norm.hide);
  const promotedSet = new Set<string>(norm.promote);

  const standard = getSlotsFor(gender).map((s) => {
    const hidden = hiddenSet.has(s.id);
    const promoted = !hidden && s.tier === 2 && promotedSet.has(s.id);
    return fromStandardSlot(s, { promoted, hidden });
  });
  const custom = norm.custom.map((c) => fromCustomSlot(c, gender));
  return [...standard, ...custom];
}

/**
 * Look up any slot ID (custom, visible standard, hidden standard, or cross-gender standard fallback).
 * Returns null if a custom slot was deleted by the user.
 */
export function findEffectiveSlot(
  slotId: string | null | undefined,
  gender: Gender,
  overlay?: MatrixOverlay | null,
): EffectiveSlot | null {
  if (!slotId) return null;
  const norm = normalizeMatrixOverlay(overlay);
  const custom = norm.custom.find((c) => c.id === slotId);
  if (custom) return fromCustomSlot(custom, gender);

  if (isEssentialSlotId(slotId)) {
    const std = getSlot(slotId);
    const hidden = norm.hide.includes(std.id);
    const promoted = !hidden && std.tier === 2 && norm.promote.includes(std.id);
    return fromStandardSlot(std, { promoted, hidden });
  }
  return null;
}

/** Display text for standard (translated) or custom (user-entered verbatim) slots. */
export function effectiveSlotText(slot: EffectiveSlot, locale: Locale): SlotText {
  if (!slot.isCustom && isEssentialSlotId(slot.id)) {
    return slotText(getSlot(slot.id), locale);
  }
  return { item: slot.item, fabric: slot.fabric, tip: slot.tip };
}

export function countOverlayChanges(gender: Gender, overlay?: MatrixOverlay | null): {
  hidden: number;
  promoted: number;
  custom: number;
  total: number;
} {
  const norm = normalizeMatrixOverlay(overlay);
  const genderIds = new Set<string>(getSlotsFor(gender).map((s) => s.id));
  const hidden = norm.hide.filter((id) => genderIds.has(id)).length;
  const promoted = norm.promote.filter((id) => genderIds.has(id)).length;
  const custom = norm.custom.length;
  return { hidden, promoted, custom, total: hidden + promoted + custom };
}

/** Merge user-checked items from an AI MatrixProposal into an overlay cleanly. */
export function applyMatrixProposal(
  overlay: MatrixOverlay,
  proposal: MatrixProposal,
  gender: Gender,
  selection: {
    hideIds: Iterable<string>;
    promoteIds: Iterable<string>;
    customIndexes: Iterable<number>;
  },
): MatrixOverlay {
  const norm = normalizeMatrixOverlay(overlay);
  const genderSlots = new Map<string, EssentialSlot>(getSlotsFor(gender).map((s) => [s.id, s]));

  const nextHide = new Set<EssentialSlotId>(norm.hide);
  const nextPromote = new Set<EssentialSlotId>(norm.promote);

  for (const id of selection.hideIds) {
    const slot = genderSlots.get(id);
    if (slot) {
      nextHide.add(slot.id);
      nextPromote.delete(slot.id);
    }
  }

  for (const id of selection.promoteIds) {
    const slot = genderSlots.get(id);
    if (slot && slot.tier === 2 && !nextHide.has(slot.id)) {
      nextPromote.add(slot.id);
    }
  }

  const nextCustom: CustomEssentialSlot[] = [...norm.custom];
  const existingIds = new Set<string>(nextCustom.map((c) => c.id));
  const selectedIndexes = new Set<number>(selection.customIndexes);

  for (let i = 0; i < proposal.addCustom.length; i++) {
    if (!selectedIndexes.has(i)) continue;
    if (nextCustom.length >= MAX_CUSTOM_SLOTS) break;
    const cand = proposal.addCustom[i];
    const id = generateCustomSlotId(existingIds);
    existingIds.add(id);
    nextCustom.push({
      id,
      tier: cand.tier,
      category: cand.category,
      item: cand.item,
      colors: cand.colors,
      fabric: cand.fabric,
      seasons: cand.seasons,
      tip: cand.tip,
    });
  }

  return normalizeMatrixOverlay({
    hide: [...nextHide],
    promote: [...nextPromote],
    custom: nextCustom,
  });
}
