"use client";

import { useEffect, useId, useState } from "react";
import { useT } from "@/i18n/client";

/**
 * Mobile-first photo input.
 * - "Take photo" uses `capture="environment"` to open the rear camera directly.
 * - "Choose from library" omits `capture` so screenshots / saved shop images work.
 * Client-side resize/compression is pending Open Decision #5 (docs/README.md).
 */
export function PhotoCapture({
  onChange,
  hint,
}: {
  onChange?: (file: File | null) => void;
  hint?: string;
}) {
  const t = useT();
  const cameraId = useId();
  const libraryId = useId();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Revoke the current blob URL when it is replaced or on unmount.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function handleFiles(files: FileList | null) {
    const next = files?.[0] ?? null;
    setPreviewUrl(next ? URL.createObjectURL(next) : null);
    onChange?.(next);
  }

  return (
    <div className="space-y-3">
      <div className="relative flex aspect-[4/3] max-h-[50dvh] w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-surface">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview
          <img src={previewUrl} alt={t.check.previewAlt} className="size-full object-contain" />
        ) : (
          <p className="px-8 text-center text-sm text-muted">
            {hint ?? t.check.defaultHint}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label
          htmlFor={cameraId}
          className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground active:opacity-90"
        >
          {t.common.takePhoto}
        </label>
        <input
          id={cameraId}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <label
          htmlFor={libraryId}
          className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold active:opacity-90"
        >
          {t.common.fromLibrary}
        </label>
        <input
          id={libraryId}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
    </div>
  );
}
