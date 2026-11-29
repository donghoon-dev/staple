"use client";

import { useState, useTransition } from "react";
import { PhotoCapture } from "@/components/photo-capture";
import { Segmented } from "@/components/segmented";
import { GarmentLabelSchema, type Gender, type GarmentLabel } from "@/domain/schemas";
import { downscaleForAI } from "@/lib/downscale-image";
import { labelGarmentAction } from "./actions";
import { LabelReview } from "./label-review";

export function AddGarmentForm() {
  const [file, setFile] = useState<File | null>(null);
  const [memo, setMemo] = useState("");
  // TODO(Step 4): take gender from the signed-in user's profile instead of a toggle.
  const [gender, setGender] = useState<Gender>("male");
  const [result, setResult] = useState<{ label: GarmentLabel; provider: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reset(nextFile: File | null) {
    setFile(nextFile);
    setResult(null);
    setError(null);
  }

  function autoLabel() {
    if (!file) return;
    setError(null);
    startTransition(async () => {
      try {
        const image = await downscaleForAI(file);
        const fd = new FormData();
        fd.set("image", image, "garment.jpg");
        fd.set("memo", memo);
        fd.set("gender", gender);
        const res = await labelGarmentAction(fd);
        if (res.ok) setResult({ label: res.label, provider: res.provider });
        else setError(res.error);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not process the photo.");
      }
    });
  }

  const editedValid = result ? GarmentLabelSchema.safeParse(result.label).success : false;

  return (
    <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
      <PhotoCapture onChange={reset} />

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">Matrix</span>
        <Segmented
          value={gender}
          options={[
            { value: "male", label: "Men's" },
            { value: "female", label: "Women's" },
          ]}
          onChange={(g) => {
            setGender(g);
            setResult(null);
          }}
        />
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Quick note (optional)</span>
        <textarea
          name="memo"
          rows={2}
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          maxLength={1000}
          placeholder="e.g. Heavy navy wool coat from last winter"
          className="w-full resize-none rounded-xl border border-border bg-surface px-3.5 py-3 text-base placeholder:text-muted focus:border-foreground focus:outline-none"
        />
      </label>

      {!result && (
        <button
          type="button"
          onClick={autoLabel}
          disabled={!file || pending}
          className="min-h-12 w-full rounded-xl bg-foreground text-sm font-semibold text-background disabled:opacity-40"
        >
          {pending ? "Labeling…" : file ? "Auto-label" : "Add a photo to continue"}
        </button>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
          {error}
        </p>
      )}

      {result && (
        <>
          <LabelReview
            label={result.label}
            gender={gender}
            provider={result.provider}
            onChange={(label) => setResult({ ...result, label })}
          />
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={autoLabel}
              disabled={pending}
              className="min-h-12 rounded-xl border border-border bg-surface text-sm font-semibold disabled:opacity-40"
            >
              {pending ? "Labeling…" : "Re-label"}
            </button>
            <button
              type="submit"
              disabled
              title="Saving arrives with Supabase (Step 4)"
              className="min-h-12 rounded-xl bg-foreground text-sm font-semibold text-background disabled:opacity-40"
            >
              {editedValid ? "Save (Step 4)" : "Fix tags to save"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
