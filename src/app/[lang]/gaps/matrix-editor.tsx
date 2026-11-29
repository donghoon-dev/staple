"use client";

import { useState, useTransition } from "react";
import { Segmented } from "@/components/segmented";
import { showToast } from "@/components/toast";
import {
  SEASONS,
  SLOT_CATEGORIES,
  type EssentialSlotId,
  type Gender,
  type Season,
  type SlotCategory,
  type SlotTier,
} from "@/data/essentials-matrix";
import { colorName } from "@/data/essentials-matrix.ko";
import {
  applyMatrixProposal,
  countOverlayChanges,
  effectiveSlotText,
  EMPTY_MATRIX_OVERLAY,
  findEffectiveSlot,
  generateCustomSlotId,
  MAX_CUSTOM_SLOTS,
  normalizeMatrixOverlay,
  resolveAllMatrixSlots,
} from "@/domain/matrix";
import type { CustomEssentialSlot, MatrixOverlay, MatrixProposal } from "@/domain/schemas";
import { useLocale, useT } from "@/i18n/client";
import { proposeMatrixOverlayAction, saveMatrixOverlayAction } from "@/server/matrix-actions";

const inputCls =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base focus:border-foreground focus:outline-none";

interface CustomDraft {
  id: string | null;
  item: string;
  tier: SlotTier;
  category: SlotCategory;
  colorsText: string;
  fabric: string;
  seasons: Season[];
  tip: string;
}

function emptyCustomDraft(): CustomDraft {
  return {
    id: null,
    item: "",
    tier: 1,
    category: "tops",
    colorsText: "black, charcoal",
    fabric: "",
    seasons: ["spring", "fall"],
    tip: "",
  };
}

function customSlotToDraft(slot: CustomEssentialSlot): CustomDraft {
  return {
    id: slot.id,
    item: slot.item,
    tier: slot.tier,
    category: slot.category,
    colorsText: slot.colors.join(", "),
    fabric: slot.fabric,
    seasons: [...slot.seasons],
    tip: slot.tip,
  };
}

export function MatrixEditor({
  gender,
  overlay,
  onOverlayChange,
  onDone,
}: {
  gender: Gender;
  overlay: MatrixOverlay;
  onOverlayChange: (next: MatrixOverlay) => void;
  onDone: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  const G = t.gaps;
  const e = t.enums;

  const [error, setError] = useState<string | null>(null);
  const [saving, startSaveTransition] = useTransition();

  // AI diff proposal state
  const [request, setRequest] = useState("");
  const [proposal, setProposal] = useState<{ data: MatrixProposal; provider: string } | null>(null);
  const [selHide, setSelHide] = useState<Set<string>>(() => new Set());
  const [selPromote, setSelPromote] = useState<Set<string>>(() => new Set());
  const [selCustom, setSelCustom] = useState<Set<number>>(() => new Set());
  const [proposing, startProposeTransition] = useTransition();

  // Custom slot add/edit form state
  const [customDraft, setCustomDraft] = useState<CustomDraft | null>(null);

  // Two-step reset state
  const [resetArmed, setResetArmed] = useState(false);

  const allSlots = resolveAllMatrixSlots(gender, overlay);
  const standardTier1 = allSlots.filter((s) => !s.isCustom && s.baseTier === 1);
  const standardTier2 = allSlots.filter((s) => !s.isCustom && s.baseTier === 2);
  const changes = countOverlayChanges(gender, overlay);

  function persistOverlay(next: MatrixOverlay, toastMsg?: string, afterSave?: () => void) {
    setError(null);
    const normalized = normalizeMatrixOverlay(next);
    startSaveTransition(async () => {
      const res = await saveMatrixOverlayAction(normalized);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onOverlayChange(res.overlay);
      if (toastMsg) showToast({ message: toastMsg });
      afterSave?.();
    });
  }

  function toggleHide(id: EssentialSlotId) {
    const isHidden = overlay.hide.includes(id);
    const nextHide = isHidden ? overlay.hide.filter((x) => x !== id) : [...overlay.hide, id];
    const nextPromote = isHidden ? overlay.promote : overlay.promote.filter((x) => x !== id);
    persistOverlay({ ...overlay, hide: nextHide, promote: nextPromote }, G.matrixSaved);
  }

  function togglePromote(id: EssentialSlotId) {
    const isPromoted = overlay.promote.includes(id);
    const nextPromote = isPromoted ? overlay.promote.filter((x) => x !== id) : [...overlay.promote, id];
    persistOverlay({ ...overlay, promote: nextPromote }, G.matrixSaved);
  }

  function removeCustom(id: string) {
    const nextCustom = overlay.custom.filter((c) => c.id !== id);
    persistOverlay({ ...overlay, custom: nextCustom }, G.matrixSaved, () => {
      if (customDraft?.id === id) setCustomDraft(null);
    });
  }

  function saveCustomForm(ev: React.FormEvent) {
    ev.preventDefault();
    if (!customDraft) return;
    const item = customDraft.item.trim();
    const fabric = customDraft.fabric.trim();
    const colors = customDraft.colorsText
      .split(",")
      .map((c) => c.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 4);
    if (!item || !fabric || colors.length === 0 || customDraft.seasons.length === 0) return;

    const existingIds = overlay.custom.map((c) => c.id);
    const id = customDraft.id ?? generateCustomSlotId(existingIds);
    const entry: CustomEssentialSlot = {
      id,
      tier: customDraft.tier,
      category: customDraft.category,
      item,
      colors,
      fabric,
      seasons: SEASONS.filter((s) => customDraft.seasons.includes(s)),
      tip: customDraft.tip.trim(),
    };

    const nextCustom = customDraft.id
      ? overlay.custom.map((c) => (c.id === customDraft.id ? entry : c))
      : [...overlay.custom, entry];

    persistOverlay({ ...overlay, custom: nextCustom }, G.matrixSaved, () => {
      setCustomDraft(null);
    });
  }

  function handlePropose(ev: React.FormEvent) {
    ev.preventDefault();
    if (!request.trim()) {
      setError(G.matrixRequestEmpty);
      return;
    }
    setError(null);
    startProposeTransition(async () => {
      const res = await proposeMatrixOverlayAction(request);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setProposal({ data: res.proposal, provider: res.provider });
      setSelHide(new Set(res.proposal.hide.map((h) => h.slotId)));
      setSelPromote(new Set(res.proposal.promote.map((p) => p.slotId)));
      setSelCustom(new Set(res.proposal.addCustom.map((_, i) => i)));
    });
  }

  function handleApplyProposal() {
    if (!proposal) return;
    const next = applyMatrixProposal(overlay, proposal.data, gender, {
      hideIds: selHide,
      promoteIds: selPromote,
      customIndexes: selCustom,
    });
    persistOverlay(next, G.matrixSaved, () => {
      setProposal(null);
      setRequest("");
    });
  }

  const selectedProposalCount = selHide.size + selPromote.size + selCustom.size;
  const totalProposalItems = proposal
    ? proposal.data.hide.length + proposal.data.promote.length + proposal.data.addCustom.length
    : 0;

  const customDraftValid =
    customDraft !== null &&
    customDraft.item.trim().length > 0 &&
    customDraft.fabric.trim().length > 0 &&
    customDraft.colorsText
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean).length > 0 &&
    customDraft.seasons.length > 0;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onDone}
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-muted active:text-foreground"
        >
          <span aria-hidden>←</span>
          <span>{G.customizeDone}</span>
        </button>
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{G.matrixTitle}</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">{G.matrixSubtitle}</p>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-2.5 text-xs text-red-800 dark:text-red-300">
          {error}
        </p>
      )}

      {/* AI structured diff assistant */}
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <div>
          <h3 className="text-sm font-semibold">{G.matrixAiTitle}</h3>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{G.matrixAiSubtitle}</p>
        </div>

        <form onSubmit={handlePropose} className="space-y-2.5">
          <textarea
            rows={2}
            maxLength={600}
            value={request}
            onChange={(ev) => setRequest(ev.target.value)}
            placeholder={G.matrixAiPlaceholder}
            disabled={proposing || saving}
            className={`${inputCls} resize-none text-sm`}
          />
          <button
            type="submit"
            disabled={proposing || saving || !request.trim()}
            className="min-h-11 w-full rounded-xl bg-foreground px-4 text-sm font-semibold text-background active:opacity-90 disabled:opacity-40"
          >
            {proposing ? G.matrixAiThinking : G.matrixAiSubmit}
          </button>
        </form>

        {proposal && (
          <div className="space-y-3 border-t border-border pt-3">
            {proposal.provider === "mock" && (
              <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                {G.matrixAiMock}
              </p>
            )}
            <p className="text-xs leading-relaxed">{proposal.data.summary}</p>

            {totalProposalItems === 0 ? (
              <p className="rounded-xl bg-background px-3 py-2.5 text-xs text-muted">{G.matrixAiEmptyProposal}</p>
            ) : (
              <div className="space-y-3">
                {proposal.data.hide.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-muted">{G.matrixAiHideLabel}</p>
                    <ul className="space-y-1.5">
                      {proposal.data.hide.map((h) => {
                        const slot = findEffectiveSlot(h.slotId, gender, overlay);
                        const checked = selHide.has(h.slotId);
                        return (
                          <li key={h.slotId}>
                            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-background p-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  const next = new Set(selHide);
                                  if (checked) next.delete(h.slotId);
                                  else next.add(h.slotId);
                                  setSelHide(next);
                                }}
                                className="mt-0.5 size-4 accent-foreground"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium">
                                  {slot ? effectiveSlotText(slot, locale).item : h.slotId}{" "}
                                  <span className="font-mono text-[10px] text-muted">{h.slotId}</span>
                                </p>
                                <p className="mt-0.5 text-[11px] leading-snug text-muted">{h.reason}</p>
                              </div>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {proposal.data.promote.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-muted">{G.matrixAiPromoteLabel}</p>
                    <ul className="space-y-1.5">
                      {proposal.data.promote.map((p) => {
                        const slot = findEffectiveSlot(p.slotId, gender, overlay);
                        const checked = selPromote.has(p.slotId);
                        return (
                          <li key={p.slotId}>
                            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-background p-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  const next = new Set(selPromote);
                                  if (checked) next.delete(p.slotId);
                                  else next.add(p.slotId);
                                  setSelPromote(next);
                                }}
                                className="mt-0.5 size-4 accent-foreground"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium">
                                  {slot ? effectiveSlotText(slot, locale).item : p.slotId}{" "}
                                  <span className="font-mono text-[10px] text-muted">{p.slotId}</span>
                                </p>
                                <p className="mt-0.5 text-[11px] leading-snug text-muted">{p.reason}</p>
                              </div>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {proposal.data.addCustom.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-semibold text-muted">{G.matrixAiAddLabel}</p>
                    <ul className="space-y-1.5">
                      {proposal.data.addCustom.map((c, idx) => {
                        const checked = selCustom.has(idx);
                        return (
                          <li key={idx}>
                            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-background p-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  const next = new Set(selCustom);
                                  if (checked) next.delete(idx);
                                  else next.add(idx);
                                  setSelCustom(next);
                                }}
                                className="mt-0.5 size-4 accent-foreground"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-medium">
                                  {c.item}{" "}
                                  <span className="text-[11px] font-normal text-muted">
                                    · T{c.tier} · {e.category[c.category]}
                                  </span>
                                </p>
                                <p className="mt-0.5 text-[11px] text-muted">
                                  {c.colors.map((col) => colorName(col, locale)).join(" · ")} — {c.fabric}
                                </p>
                                <p className="mt-0.5 text-[11px] leading-snug text-muted">{c.reason}</p>
                              </div>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setProposal(null)}
                disabled={saving}
                className="min-h-10 rounded-xl border border-border bg-background text-xs font-semibold active:opacity-80"
              >
                {G.matrixAiDismiss}
              </button>
              {totalProposalItems > 0 && (
                <button
                  type="button"
                  onClick={handleApplyProposal}
                  disabled={saving || selectedProposalCount === 0}
                  className="min-h-10 rounded-xl bg-accent text-xs font-semibold text-accent-foreground active:opacity-90 disabled:opacity-40"
                >
                  {saving ? t.common.saving : G.matrixAiApply(selectedProposalCount)}
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Personal custom slots */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">{G.matrixCustomTitle}</h3>
          <span className="text-xs tabular-nums text-muted">
            {overlay.custom.length} / {MAX_CUSTOM_SLOTS}
          </span>
        </div>

        {overlay.custom.length === 0 && !customDraft && (
          <p className="rounded-2xl border border-dashed border-border bg-surface/50 px-4 py-3 text-xs text-muted">
            {G.matrixCustomEmpty}
          </p>
        )}

        {overlay.custom.length > 0 && (
          <ul className="space-y-2">
            {overlay.custom.map((slot) => (
              <li key={slot.id} className="rounded-xl border border-border bg-surface px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold">
                        T{slot.tier}
                      </span>
                      <span className="text-[11px] text-muted">{e.category[slot.category]}</span>
                      <span className="font-mono text-[10px] text-muted">{slot.id}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium leading-snug">{slot.item}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {slot.colors.map((c) => colorName(c, locale)).join(" · ")} — {slot.fabric}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {slot.seasons.map((s) => e.season[s]).join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setCustomDraft(customSlotToDraft(slot))}
                      className="min-h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-medium active:opacity-80"
                    >
                      {G.matrixCustomEdit}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => removeCustom(slot.id)}
                      className="min-h-8 rounded-lg border border-border px-2.5 text-xs font-medium text-red-700 active:opacity-80 dark:text-red-300"
                    >
                      {G.matrixCustomDelete}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {customDraft ? (
          <form onSubmit={saveCustomForm} className="space-y-3 rounded-2xl border border-border bg-surface p-4">
            <p className="text-sm font-semibold">
              {customDraft.id ? G.matrixFormTitleEdit : G.matrixFormTitleAdd}
            </p>

            <Field label={G.matrixFormName}>
              <input
                className={inputCls}
                maxLength={80}
                value={customDraft.item}
                placeholder={G.matrixFormNamePlaceholder}
                onChange={(ev) => setCustomDraft({ ...customDraft, item: ev.target.value })}
              />
            </Field>

            <Field label={G.matrixFormTier}>
              <Segmented
                value={String(customDraft.tier) as "1" | "2"}
                options={[
                  { value: "1", label: G.matrixFormTier1 },
                  { value: "2", label: G.matrixFormTier2 },
                ]}
                onChange={(v) => setCustomDraft({ ...customDraft, tier: v === "2" ? 2 : 1 })}
              />
            </Field>

            <Field label={G.matrixFormCategory}>
              <select
                className={inputCls}
                value={customDraft.category}
                onChange={(ev) =>
                  setCustomDraft({ ...customDraft, category: ev.target.value as SlotCategory })
                }
              >
                {SLOT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {e.category[cat]}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={G.matrixFormColors}>
              <input
                className={inputCls}
                maxLength={120}
                value={customDraft.colorsText}
                placeholder={G.matrixFormColorsPlaceholder}
                onChange={(ev) => setCustomDraft({ ...customDraft, colorsText: ev.target.value })}
              />
            </Field>

            <Field label={G.matrixFormFabric}>
              <input
                className={inputCls}
                maxLength={120}
                value={customDraft.fabric}
                placeholder={G.matrixFormFabricPlaceholder}
                onChange={(ev) => setCustomDraft({ ...customDraft, fabric: ev.target.value })}
              />
            </Field>

            <Field label={G.matrixFormSeasons}>
              <div className="flex flex-wrap gap-2">
                {SEASONS.map((s) => {
                  const on = customDraft.seasons.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        const next = on
                          ? customDraft.seasons.filter((x) => x !== s)
                          : [...customDraft.seasons, s];
                        if (next.length > 0) {
                          setCustomDraft({
                            ...customDraft,
                            seasons: SEASONS.filter((x) => next.includes(x)),
                          });
                        }
                      }}
                      className={`min-h-9 rounded-full border px-3 text-xs font-medium ${
                        on
                          ? "border-foreground bg-foreground text-background"
                          : "border-border text-muted"
                      }`}
                    >
                      {e.season[s]}
                    </button>
                  );
                })}
              </div>
            </Field>

            <Field label={G.matrixFormTip}>
              <input
                className={inputCls}
                maxLength={240}
                value={customDraft.tip}
                placeholder={G.matrixFormTipPlaceholder}
                onChange={(ev) => setCustomDraft({ ...customDraft, tip: ev.target.value })}
              />
            </Field>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={() => setCustomDraft(null)}
                className="min-h-11 rounded-xl border border-border bg-background text-sm font-semibold active:opacity-80"
              >
                {G.matrixFormCancel}
              </button>
              <button
                type="submit"
                disabled={saving || !customDraftValid}
                className="min-h-11 rounded-xl bg-foreground text-sm font-semibold text-background active:opacity-90 disabled:opacity-40"
              >
                {saving ? t.common.saving : G.matrixFormSave}
              </button>
            </div>
          </form>
        ) : overlay.custom.length < MAX_CUSTOM_SLOTS ? (
          <button
            type="button"
            disabled={saving}
            onClick={() => setCustomDraft(emptyCustomDraft())}
            className="min-h-11 w-full rounded-xl border border-border bg-surface text-sm font-semibold active:opacity-80"
          >
            {G.matrixCustomAdd}
          </button>
        ) : (
          <p className="text-xs text-muted">{G.matrixCustomLimit}</p>
        )}
      </section>

      {/* Standard Tier 1 */}
      <section className="space-y-2.5">
        <div>
          <h3 className="text-sm font-semibold">{G.matrixStandardTier1}</h3>
          <p className="mt-0.5 text-xs text-muted">{G.matrixHiddenNote}</p>
        </div>
        <ul className="space-y-2">
          {standardTier1.map((slot) => {
            const text = effectiveSlotText(slot, locale);
            return (
              <li
                key={slot.id}
                className={`rounded-xl border border-border bg-surface px-4 py-3 ${
                  slot.hidden ? "opacity-55" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className={`text-sm font-medium leading-snug ${slot.hidden ? "line-through" : ""}`}>
                        {text.item}
                      </p>
                      {slot.hidden && (
                        <span className="rounded-full bg-border px-2 py-0.5 text-[10px] font-medium text-muted">
                          {G.hiddenBadge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] text-muted">
                      {slot.id} · {e.category[slot.category]}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => toggleHide(slot.id as EssentialSlotId)}
                    className={`min-h-8 shrink-0 rounded-lg border px-2.5 text-xs font-medium active:opacity-80 disabled:opacity-40 ${
                      slot.hidden
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-background text-muted"
                    }`}
                  >
                    {slot.hidden ? G.matrixRestore : G.matrixHide}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Standard Tier 2 */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-semibold">{G.matrixStandardTier2}</h3>
        <ul className="space-y-2">
          {standardTier2.map((slot) => {
            const text = effectiveSlotText(slot, locale);
            return (
              <li
                key={slot.id}
                className={`rounded-xl border border-border bg-surface px-4 py-3 ${
                  slot.hidden ? "opacity-55" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className={`text-sm font-medium leading-snug ${slot.hidden ? "line-through" : ""}`}>
                        {text.item}
                      </p>
                      {slot.promoted && (
                        <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold">
                          {G.promotedBadge}
                        </span>
                      )}
                      {slot.hidden && (
                        <span className="rounded-full bg-border px-2 py-0.5 text-[10px] font-medium text-muted">
                          {G.hiddenBadge}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] text-muted">
                      {slot.id} · {e.category[slot.category]}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {!slot.hidden && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => togglePromote(slot.id as EssentialSlotId)}
                        className={`min-h-8 rounded-lg border px-2.5 text-xs font-medium active:opacity-80 disabled:opacity-40 ${
                          slot.promoted
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border bg-background text-foreground"
                        }`}
                      >
                        {slot.promoted ? G.matrixDemote : G.matrixPromote}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => toggleHide(slot.id as EssentialSlotId)}
                      className={`min-h-8 rounded-lg border px-2.5 text-xs font-medium active:opacity-80 disabled:opacity-40 ${
                        slot.hidden
                          ? "border-foreground bg-foreground text-background"
                          : "border-border bg-background text-muted"
                      }`}
                    >
                      {slot.hidden ? G.matrixRestore : G.matrixHide}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Two-step reset */}
      {changes.total > 0 && (
        <section className="border-t border-border pt-4">
          {resetArmed ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => setResetArmed(false)}
                className="min-h-11 rounded-xl border border-border bg-surface text-sm font-semibold"
              >
                {G.matrixResetCancel}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  persistOverlay(EMPTY_MATRIX_OVERLAY, G.matrixResetDone, () => {
                    setResetArmed(false);
                    setCustomDraft(null);
                    setProposal(null);
                  })
                }
                className="min-h-11 rounded-xl bg-red-700 text-sm font-semibold text-white disabled:opacity-50"
              >
                {G.matrixResetConfirm}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => setResetArmed(true)}
              className="min-h-11 w-full rounded-xl border border-border text-sm font-medium text-red-700 dark:text-red-300"
            >
              {G.matrixReset}
            </button>
          )}
        </section>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
    </div>
  );
}
