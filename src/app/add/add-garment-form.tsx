"use client";

import { useState } from "react";
import { PhotoCapture } from "@/components/photo-capture";

export function AddGarmentForm() {
  const [file, setFile] = useState<File | null>(null);

  return (
    <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
      <PhotoCapture onChange={setFile} />

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Quick note (optional)</span>
        <textarea
          name="memo"
          rows={2}
          placeholder="e.g. Heavy navy wool coat from last winter"
          className="w-full resize-none rounded-xl border border-border bg-surface px-3.5 py-3 text-base placeholder:text-muted focus:border-foreground focus:outline-none"
        />
      </label>

      <button
        type="submit"
        disabled
        className="min-h-12 w-full rounded-xl bg-foreground text-sm font-semibold text-background disabled:opacity-40"
      >
        {file ? "Auto-label (AI coming in Step 3)" : "Add a photo to continue"}
      </button>
    </form>
  );
}
