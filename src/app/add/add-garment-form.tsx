"use client";

import { useState, useTransition } from "react";
import { PhotoCapture } from "@/components/photo-capture";
import { GarmentLabelSchema, type Gender, type GarmentLabel } from "@/domain/schemas";
import { downscaleForAI } from "@/lib/downscale-image";
import { labelGarmentAction, saveGarmentAction } from "./actions";
import { LabelReview } from "./label-review";

export function AddGarmentForm({ gender }: { gender: Gender }) {
  const [file, setFile] = useState<File | null>(null);
  const [memo, setMemo] = useState("");
  // Downscaled JPEG sent to the AI; the same blob is what gets stored (ADR 0010).
  const [image, setImage] = useState<Blob | null>(null);
  const [result, setResult] = useState<{ label: GarmentLabel; provider: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reset(nextFile: File | null) {
    setFile(nextFile);
    setImage(null);
    setResult(null);
    setError(null);
  }

  function autoLabel() {
    if (!file) return;
    setError(null);
    startTransition(async () => {
      try {
        const small = image ?? (await downscaleForAI(file));
        setImage(small);
        const fd = new FormData();
        fd.set("image", small, "garment.jpg");
        fd.set("memo", memo);
        const res = await labelGarmentAction(fd);
        if (res.ok) setResult({ label: res.label, provider: res.provider });
        else setError(res.error);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not process the photo.");
      }
    });
  }

  function save() {
    if (!result || !image) return;
    setError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("image", image, "garment.jpg");
      fd.set("label", JSON.stringify(result.label));
      fd.set("memo", memo);
      // Redirects to /closet on success; only failures return.
      const res = await saveGarmentAction(fd);
      if (res && !res.ok) setError(res.error);
    });
  }

  const editedValid = result ? GarmentLabelSchema.safeParse(result.label).success : false;

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <PhotoCapture onChange={reset} />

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
              disabled={!editedValid || pending}
              className="min-h-12 rounded-xl bg-foreground text-sm font-semibold text-background disabled:opacity-40"
            >
              {pending ? "Working…" : editedValid ? "Save to closet" : "Fix tags to save"}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
