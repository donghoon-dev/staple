"use client";

import { useActionState, useState } from "react";
import { Segmented } from "@/components/segmented";
import type { BodyTraits, Gender, Lifestyle, Profile } from "@/domain/schemas";
import { useT } from "@/i18n/client";
import { saveProfileAction } from "./actions";

const inputCls =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base focus:border-foreground focus:outline-none";

const LIFESTYLES: Lifestyle[] = ["business_formal", "business_casual", "smart_casual", "relaxed_casual"];

type TraitKey = Exclude<keyof BodyTraits, "notes">;
type TraitValue = NonNullable<BodyTraits[TraitKey]>;
const TRAITS: { key: TraitKey; options: TraitValue[] }[] = [
  { key: "shoulders", options: ["narrow", "average", "broad"] },
  { key: "lowerBody", options: ["slim", "average", "developed"] },
  { key: "neck", options: ["short", "average", "long"] },
  { key: "temperature", options: ["runs_cold", "neutral", "runs_hot"] },
];

export function ProfileForm({ profile, next }: { profile: Profile | null; next?: string }) {
  const t = useT();
  const P = t.profile;
  const [state, action, pending] = useActionState(saveProfileAction, null);
  const [gender, setGender] = useState<Gender>(profile?.gender ?? "male");
  const [heightCm, setHeightCm] = useState(profile ? String(profile.heightCm) : "");
  const [weightKg, setWeightKg] = useState(profile ? String(profile.weightKg) : "");
  const [lifestyle, setLifestyle] = useState<Lifestyle>(profile?.lifestyle ?? "smart_casual");
  const [traits, setTraits] = useState<Partial<Record<TraitKey, string>>>({
    shoulders: profile?.bodyTraits.shoulders,
    lowerBody: profile?.bodyTraits.lowerBody,
    neck: profile?.bodyTraits.neck,
    temperature: profile?.bodyTraits.temperature,
  });
  const [traitNotes, setTraitNotes] = useState(profile?.bodyTraits.notes ?? "");
  const [avoidNotes, setAvoidNotes] = useState(profile?.avoidNotes ?? "");

  return (
    <form action={action} className="space-y-5 rounded-2xl border border-border bg-surface p-4">
      <input type="hidden" name="gender" value={gender} />
      {TRAITS.map((tr) => (
        <input key={tr.key} type="hidden" name={tr.key} value={traits[tr.key] ?? ""} />
      ))}
      {next && <input type="hidden" name="next" value={next} />}

      <Field label={P.matrix}>
        <Segmented
          value={gender}
          options={[
            { value: "male", label: t.enums.gender.male },
            { value: "female", label: t.enums.gender.female },
          ]}
          onChange={setGender}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label={P.height}>
          <input
            name="heightCm"
            type="number"
            inputMode="decimal"
            min={100}
            max={230}
            step="0.1"
            required
            value={heightCm}
            onChange={(e) => setHeightCm(e.target.value)}
            className={inputCls}
          />
        </Field>
        <Field label={P.weight}>
          <input
            name="weightKg"
            type="number"
            inputMode="decimal"
            min={30}
            max={250}
            step="0.1"
            required
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            className={inputCls}
          />
        </Field>
      </div>

      <Field label={P.lifestyle}>
        <select
          name="lifestyle"
          value={lifestyle}
          onChange={(e) => setLifestyle(e.target.value as Lifestyle)}
          className={inputCls}
        >
          {LIFESTYLES.map((l) => (
            <option key={l} value={l}>
              {t.enums.lifestyle[l]}
            </option>
          ))}
        </select>
      </Field>

      <div className="space-y-3">
        <p className="text-xs font-medium text-muted">{P.traits}</p>
        {TRAITS.map((tr) => (
          <div key={tr.key} className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm">{t.enums.trait[tr.key]}</span>
            <div className="inline-flex rounded-full border border-border bg-background p-0.5">
              {tr.options.map((o) => {
                const on = traits[tr.key] === o;
                return (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTraits({ ...traits, [tr.key]: on ? undefined : o })}
                    className={`min-h-9 rounded-full px-2.5 text-xs font-medium ${
                      on ? "bg-foreground text-background" : "text-muted"
                    }`}
                  >
                    {t.enums.traitValue[o]}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <input
          name="traitNotes"
          maxLength={500}
          value={traitNotes}
          onChange={(e) => setTraitNotes(e.target.value)}
          placeholder={P.traitNotes}
          className={inputCls}
        />
      </div>

      <Field label={P.avoid}>
        <textarea
          name="avoidNotes"
          rows={2}
          maxLength={1000}
          value={avoidNotes}
          onChange={(e) => setAvoidNotes(e.target.value)}
          placeholder={P.avoidPlaceholder}
          className={`${inputCls} resize-none`}
        />
      </Field>

      {state && (
        <p
          role="status"
          className={`rounded-xl px-3.5 py-3 text-sm ${
            state.ok ? "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300" : "bg-red-600/10 text-red-800 dark:text-red-300"
          }`}
        >
          {state.message}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-xl bg-foreground text-sm font-semibold text-background disabled:opacity-50"
      >
        {pending ? t.common.saving : P.save}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}
