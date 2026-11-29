"use client";

import { useActionState, useState } from "react";
import { Segmented } from "@/components/segmented";
import type { BodyTraits, Gender, Lifestyle, Profile } from "@/domain/schemas";
import { saveProfileAction } from "./actions";

const inputCls =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-base focus:border-foreground focus:outline-none";

const LIFESTYLES: { value: Lifestyle; label: string }[] = [
  { value: "business_formal", label: "Business formal" },
  { value: "business_casual", label: "Business casual" },
  { value: "smart_casual", label: "Smart casual" },
  { value: "relaxed_casual", label: "Relaxed casual" },
];

type TraitKey = Exclude<keyof BodyTraits, "notes">;
const TRAITS: { key: TraitKey; label: string; options: string[] }[] = [
  { key: "shoulders", label: "Shoulders", options: ["narrow", "average", "broad"] },
  { key: "lowerBody", label: "Lower body", options: ["slim", "average", "developed"] },
  { key: "neck", label: "Neck", options: ["short", "average", "long"] },
  { key: "temperature", label: "Temperature", options: ["runs_cold", "neutral", "runs_hot"] },
];

const pretty = (v: string) => v.replace("runs_", "runs ").replaceAll("_", " ");

export function ProfileForm({ profile, next }: { profile: Profile | null; next?: string }) {
  const [state, action, pending] = useActionState(saveProfileAction, null);
  const [gender, setGender] = useState<Gender>(profile?.gender ?? "male");
  const [traits, setTraits] = useState<Partial<Record<TraitKey, string>>>({
    shoulders: profile?.bodyTraits.shoulders,
    lowerBody: profile?.bodyTraits.lowerBody,
    neck: profile?.bodyTraits.neck,
    temperature: profile?.bodyTraits.temperature,
  });

  return (
    <form action={action} className="space-y-5 rounded-2xl border border-border bg-surface p-4">
      <input type="hidden" name="gender" value={gender} />
      {TRAITS.map((t) => (
        <input key={t.key} type="hidden" name={t.key} value={traits[t.key] ?? ""} />
      ))}
      {next && <input type="hidden" name="next" value={next} />}

      <Field label="Essentials matrix">
        <Segmented
          value={gender}
          options={[
            { value: "male", label: "Men's" },
            { value: "female", label: "Women's" },
          ]}
          onChange={setGender}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Height (cm)">
          <input
            name="heightCm"
            type="number"
            inputMode="decimal"
            min={100}
            max={230}
            step="0.1"
            required
            defaultValue={profile?.heightCm}
            className={inputCls}
          />
        </Field>
        <Field label="Weight (kg)">
          <input
            name="weightKg"
            type="number"
            inputMode="decimal"
            min={30}
            max={250}
            step="0.1"
            required
            defaultValue={profile?.weightKg}
            className={inputCls}
          />
        </Field>
      </div>

      <Field label="Lifestyle">
        <select name="lifestyle" defaultValue={profile?.lifestyle ?? "smart_casual"} className={inputCls}>
          {LIFESTYLES.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
      </Field>

      <div className="space-y-3">
        <p className="text-xs font-medium text-muted">Body traits (optional, tap again to clear)</p>
        {TRAITS.map((t) => (
          <div key={t.key} className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm">{t.label}</span>
            <div className="inline-flex rounded-full border border-border bg-background p-0.5">
              {t.options.map((o) => {
                const on = traits[t.key] === o;
                return (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTraits({ ...traits, [t.key]: on ? undefined : o })}
                    className={`min-h-9 rounded-full px-2.5 text-xs font-medium ${
                      on ? "bg-foreground text-background" : "text-muted"
                    }`}
                  >
                    {pretty(o)}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <input
          name="traitNotes"
          maxLength={500}
          defaultValue={profile?.bodyTraits.notes}
          placeholder="Other notes (e.g. long arms)"
          className={inputCls}
        />
      </div>

      <Field label="Avoid">
        <textarea
          name="avoidNotes"
          rows={2}
          maxLength={1000}
          defaultValue={profile?.avoidNotes}
          placeholder="Fabrics, fits or colors you dislike"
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
        {pending ? "Saving…" : "Save profile"}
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
