"use client";

import { useEffect, useId, useState } from "react";
import { ImageCropperModal } from "@/components/image-cropper";
import { useT } from "@/i18n/client";

/**
 * Mobile-first photo input.
 * - "Take photo" uses `capture="environment"` to open the rear camera directly.
 * - "Choose from library" omits `capture` so screenshots / saved shop images work.
 * - When `enableCrop` is true, lets the user crop/rotate the photo while preserving the original
 *   uncropped file so re-cropping always starts from the full frame.
 */
export function PhotoCapture({
  onChange,
  hint,
  enableCrop = false,
}: {
  onChange?: (file: File | null) => void;
  hint?: string;
  enableCrop?: boolean;
}) {
  const t = useT();
  const cameraId = useId();
  const libraryId = useId();
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [croppedUrl, setCroppedUrl] = useState<string | null>(null);
  const [cropping, setCropping] = useState(false);

  // Revoke object URLs when replaced or on unmount.
  useEffect(() => {
    if (!originalUrl) return;
    return () => URL.revokeObjectURL(originalUrl);
  }, [originalUrl]);

  useEffect(() => {
    if (!croppedUrl) return;
    return () => URL.revokeObjectURL(croppedUrl);
  }, [croppedUrl]);

  const previewUrl = croppedUrl ?? originalUrl;

  function handleFiles(files: FileList | null) {
    const next = files?.[0] ?? null;
    setOriginalFile(next);
    setOriginalUrl(next ? URL.createObjectURL(next) : null);
    setCroppedUrl(null);
    onChange?.(next);
  }

  function handleCropped(blob: Blob) {
    const croppedFile = new File([blob], "cropped.jpg", { type: blob.type || "image/jpeg" });
    setCroppedUrl(URL.createObjectURL(croppedFile));
    setCropping(false);
    onChange?.(croppedFile);
  }

  return (
    <div className="space-y-3">
      <div className="relative flex aspect-[4/3] max-h-[50dvh] w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-surface">
        {previewUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
            <img src={previewUrl} alt={t.check.previewAlt} className="size-full object-contain" />
            {enableCrop && (
              <button
                type="button"
                onClick={() => setCropping(true)}
                className="absolute right-2.5 bottom-2.5 min-h-9 rounded-full bg-black/75 px-3.5 text-xs font-semibold text-white backdrop-blur-sm active:opacity-80"
              >
                {t.cropper.title}
              </button>
            )}
          </>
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
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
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
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {cropping && originalUrl && (
        <ImageCropperModal
          src={originalUrl}
          sourceBlob={originalFile ?? undefined}
          onCancel={() => setCropping(false)}
          onConfirm={handleCropped}
        />
      )}
    </div>
  );
}
