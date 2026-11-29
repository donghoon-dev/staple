"use client";

import { useState, useTransition } from "react";
import { LabelReview } from "@/components/label-review";
import { showToast } from "@/components/toast";
import { getSlot } from "@/data/essentials-matrix";
import { colorName, slotText } from "@/data/essentials-matrix.ko";
import { GarmentLabelSchema, type Garment, type GarmentLabel, type Gender } from "@/domain/schemas";
import { useLocale, useT } from "@/i18n/client";
import { updateGarmentAction } from "../actions";
import { DeleteGarment } from "./delete-garment";

function toEditableLabel(g: Garment): GarmentLabel {
  return {
    title: g.title,
    categoryMajor: g.categoryMajor,
    categoryMinor: g.categoryMinor,
    essentialSlotId: g.essentialSlotId,
    colors: {
      primary: g.colors.primary,
      secondary: [...g.colors.secondary],
      tone: g.colors.tone,
    },
    material: g.material,
    weightLevel: g.weightLevel,
    seasons: [...g.seasons],
    fit: g.fit,
    role: g.role,
  };
}

export function GarmentDetailClient({
  initialGarment,
  imageUrl,
  gender,
}: {
  initialGarment: Garment;
  imageUrl: string | null;
  gender: Gender;
}) {
  const t = useT();
  const locale = useLocale();
  const e = t.enums;

  const [garment, setGarment] = useState<Garment>(initialGarment);
  const [editing, setEditing] = useState(false);
  const [draftLabel, setDraftLabel] = useState<GarmentLabel>(() => toEditableLabel(initialGarment));
  const [draftMemo, setDraftMemo] = useState<string>(initialGarment.memo ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, startTransition] = useTransition();

  const valid = GarmentLabelSchema.safeParse(draftLabel).success;
  const slot = garment.essentialSlotId ? getSlot(garment.essentialSlotId) : undefined;

  function startEdit() {
    setDraftLabel(toEditableLabel(garment));
    setDraftMemo(garment.memo ?? "");
    setError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setError(null);
    setEditing(false);
  }

  function handleSave(ev: React.FormEvent) {
    ev.preventDefault();
    if (!valid) return;
    setError(null);
    startTransition(async () => {
      const res = await updateGarmentAction(garment.id, JSON.stringify(draftLabel), draftMemo);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setGarment(res.garment);
      setEditing(false);
      showToast({ message: t.garment.saved });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const rows: [string, string][] = [
    [t.garment.category, `${e.category[garment.categoryMajor]} · ${garment.categoryMinor}`],
    [
      t.garment.slot,
      garment.essentialSlotId
        ? `${garment.essentialSlotId}${slot ? ` · ${slotText(slot, locale).item}` : ""}`
        : t.common.none,
    ],
    [
      t.garment.color,
      `${[garment.colors.primary, ...garment.colors.secondary].map((c) => colorName(c, locale)).join(", ")} · ${e.tone[garment.colors.tone]}`,
    ],
    [t.garment.material, garment.material],
    [t.garment.weight, e.weight[garment.weightLevel]],
    [t.garment.seasons, garment.seasons.map((s) => e.season[s]).join(", ")],
    [t.garment.fit, e.fit[garment.fit]],
    [t.garment.role, e.role[garment.role]],
  ];

  return (
    <article className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
          <img
            src={imageUrl}
            alt={garment.title}
            className={`${editing ? "max-h-[40dvh]" : "max-h-[60dvh]"} w-full object-contain`}
          />
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center text-sm text-muted">
            {t.common.photoUnavailable}
          </div>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4">
          <LabelReview
            key={garment.id}
            label={draftLabel}
            gender={gender}
            heading={t.garment.editTitle}
            onChange={setDraftLabel}
          />

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t.garment.memo}</span>
            <textarea
              rows={3}
              value={draftMemo}
              onChange={(ev) => setDraftMemo(ev.target.value)}
              maxLength={1000}
              placeholder={t.garment.memoPlaceholder}
              className="w-full resize-none rounded-xl border border-border bg-surface px-3.5 py-3 text-base placeholder:text-muted focus:border-foreground focus:outline-none"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={cancelEdit}
              className="min-h-12 rounded-xl border border-border bg-surface text-sm font-semibold active:opacity-80 disabled:opacity-40"
            >
              {t.garment.cancel}
            </button>
            <button
              type="submit"
              disabled={!valid || saving}
              className="min-h-12 rounded-xl bg-foreground text-sm font-semibold text-background active:opacity-90 disabled:opacity-40"
            >
              {saving ? t.common.saving : valid ? t.garment.saveChanges : t.review.fixToSave}
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{garment.title}</h1>
            <button
              type="button"
              onClick={startEdit}
              className="min-h-10 shrink-0 rounded-xl border border-border bg-surface px-3.5 text-sm font-medium active:opacity-80"
            >
              {t.garment.edit}
            </button>
          </div>

          <dl className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {rows.map(([k, v]) => (
              <div key={k} className="flex min-h-12 items-start justify-between gap-4 px-4 py-3">
                <dt className="shrink-0 text-sm text-muted">{k}</dt>
                <dd className="text-right text-sm">{v}</dd>
              </div>
            ))}
          </dl>

          {garment.memo && <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted">{garment.memo}</p>}

          <DeleteGarment id={garment.id} />
        </>
      )}
    </article>
  );
}
