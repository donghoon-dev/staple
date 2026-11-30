"use client";

import { useState } from "react";
import { SEASONS } from "@/data/essentials-matrix";
import { effectiveSlotText, findEffectiveSlot, resolveEffectiveMatrix } from "@/domain/matrix";
import {
  categoryHasFitAndWeight,
  CategoryMajorSchema,
  ColorToneSchema,
  FitSchema,
  GarmentRoleSchema,
  WeightLevelSchema,
  type GarmentLabel,
  type Gender,
  type MatrixOverlay,
} from "@/domain/schemas";
import { Segmented } from "@/components/segmented";
import { useLocale, useT } from "@/i18n/client";

const LOW_CONFIDENCE = 0.6;

const inputCls =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base focus:border-foreground focus:outline-none";

/** Editable garment tags used both for AI draft review (F2) and editing saved garments. */
export function LabelReview({
  label,
  gender,
  overlay,
  provider,
  heading,
  onChange,
}: {
  label: GarmentLabel;
  gender: Gender;
  overlay?: MatrixOverlay;
  provider?: string;
  heading?: string;
  onChange: (next: GarmentLabel) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const L = t.labelReview;
  const e = t.enums;
  const [secondaryText, setSecondaryText] = useState(() => label.colors.secondary.join(", "));
  const set = <K extends keyof GarmentLabel>(key: K, value: GarmentLabel[K]) =>
    onChange({ ...label, [key]: value });
  const activeSlots = resolveEffectiveMatrix(gender, overlay);
  const currentHiddenOrExtra =
    label.essentialSlotId && !activeSlots.some((s) => s.id === label.essentialSlotId)
      ? findEffectiveSlot(label.essentialSlotId, gender, overlay)
      : null;
  const slots = currentHiddenOrExtra ? [...activeSlots, currentHiddenOrExtra] : activeSlots;
  const unknownSlotId =
    label.essentialSlotId && !slots.some((s) => s.id === label.essentialSlotId)
      ? label.essentialSlotId
      : null;
  const lowConfidence = label.confidence !== undefined && label.confidence < LOW_CONFIDENCE;
  const hasFitAndWeight = categoryHasFitAndWeight(label.categoryMajor);

  function handleCategoryChange(nextCategory: GarmentLabel["categoryMajor"]) {
    const nextHas = categoryHasFitAndWeight(nextCategory);
    onChange({
      ...label,
      categoryMajor: nextCategory,
      weightLevel: nextHas ? (label.weightLevel ?? "mid") : null,
      fit: nextHas ? (label.fit ?? "regular") : null,
    });
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold">{heading ?? L.title}</p>
        {provider && (
          <span className="rounded-full bg-border px-2 py-0.5 font-mono text-[10px] text-muted">{provider}</span>
        )}
      </div>

      {provider === "mock" && (
        <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
          {L.mock}
        </p>
      )}
      {lowConfidence && (
        <p className="rounded-xl bg-accent/10 px-3 py-2 text-xs">
          {L.lowConfidence(Math.round(label.confidence! * 100))}
        </p>
      )}

      <Field label={L.name}>
        <input className={inputCls} value={label.title} onChange={(e) => set("title", e.target.value)} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label={L.category}>
          <Select
            value={label.categoryMajor}
            options={CategoryMajorSchema.options}
            labels={e.category}
            onChange={handleCategoryChange}
          />
        </Field>
        <Field label={L.type}>
          <input
            className={inputCls}
            value={label.categoryMinor}
            onChange={(e) => set("categoryMinor", e.target.value)}
          />
        </Field>
      </div>

      <Field label={L.slot}>
        <select
          className={inputCls}
          value={label.essentialSlotId ?? ""}
          onChange={(e) => set("essentialSlotId", (e.target.value || null) as GarmentLabel["essentialSlotId"])}
        >
          <option value="">{L.slotNone}</option>
          {slots.map((s) => (
            <option key={s.id} value={s.id}>
              {s.id} · {effectiveSlotText(s, locale).item}
            </option>
          ))}
          {unknownSlotId && <option value={unknownSlotId}>{unknownSlotId}</option>}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label={L.mainColor}>
          <input
            className={inputCls}
            value={label.colors.primary}
            onChange={(e) => set("colors", { ...label.colors, primary: e.target.value })}
          />
        </Field>
        <Field label={L.tone}>
          <Select
            value={label.colors.tone}
            options={ColorToneSchema.options}
            labels={e.tone}
            onChange={(v) => set("colors", { ...label.colors, tone: v })}
          />
        </Field>
      </div>

      <Field label={L.secondaryColors}>
        <input
          className={inputCls}
          value={secondaryText}
          placeholder={L.secondaryPlaceholder}
          onChange={(e) => {
            const raw = e.target.value;
            setSecondaryText(raw);
            const secondary = raw
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            set("colors", { ...label.colors, secondary });
          }}
        />
      </Field>

      <Field label={L.material}>
        <input className={inputCls} value={label.material} onChange={(e) => set("material", e.target.value)} />
      </Field>

      {hasFitAndWeight && (
        <Field label={L.weight}>
          <Segmented
            value={label.weightLevel ?? "mid"}
            options={WeightLevelSchema.options.map((v) => ({ value: v, label: e.weight[v] }))}
            onChange={(v) => set("weightLevel", v)}
          />
        </Field>
      )}

      <Field label={L.seasons}>
        <div className="flex flex-wrap gap-2">
          {SEASONS.map((s) => {
            const on = label.seasons.includes(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  const next = on ? label.seasons.filter((x) => x !== s) : [...label.seasons, s];
                  if (next.length) set("seasons", SEASONS.filter((x) => next.includes(x)));
                }}
                className={`min-h-9 rounded-full border px-3 text-xs font-medium ${
                  on ? "border-foreground bg-foreground text-background" : "border-border text-muted"
                }`}
              >
                {e.season[s]}
              </button>
            );
          })}
        </div>
      </Field>

      {hasFitAndWeight && (
        <Field label={L.fit}>
          <Segmented
            value={label.fit ?? "regular"}
            options={FitSchema.options.map((v) => ({ value: v, label: e.fit[v] }))}
            onChange={(v) => set("fit", v)}
          />
        </Field>
      )}

      <Field label={L.role}>
        <Segmented
          value={label.role}
          options={GarmentRoleSchema.options.map((v) => ({ value: v, label: e.role[v] }))}
          onChange={(v) => set("role", v)}
        />
      </Field>
    </section>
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

function Select<T extends string>({
  value,
  options,
  labels,
  onChange,
}: {
  value: T;
  options: readonly T[];
  labels: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value as T)}>
      {options.map((o) => (
        <option key={o} value={o}>
          {labels[o]}
        </option>
      ))}
    </select>
  );
}
