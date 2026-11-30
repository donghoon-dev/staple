"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { notifyDraftsChanged } from "@/components/draft-watcher";
import { ImageCropperModal } from "@/components/image-cropper";
import { showToast } from "@/components/toast";
import { useT } from "@/i18n/client";
import { downscaleForAI } from "@/lib/downscale-image";
import { uploadGarmentPhotoAction } from "@/server/draft-actions";

type ItemStatus = "staged" | "waiting" | "uploading" | "done" | "error";

const MAX_CONCURRENT_UPLOADS = 3;

interface Item {
  key: number;
  /** Original uncropped photo kept locally so re-cropping starts from the full frame. */
  originalFile: File;
  originalUrl: string;
  /** File actually sent to AI (equals `originalFile` until cropped). */
  file: File;
  previewUrl: string;
  cropped: boolean;
  status: ItemStatus;
  error?: string;
}

function revokeItemUrls(item: Item) {
  URL.revokeObjectURL(item.originalUrl);
  if (item.previewUrl !== item.originalUrl) {
    URL.revokeObjectURL(item.previewUrl);
  }
}

/**
 * Pick or shoot as many photos as needed into a local staging grid, crop or remove any of them,
 * and explicitly trigger upload + background AI labeling with one tap (ADR 0011).
 */
export function AddPhotos() {
  const t = useT();
  const cameraId = useId();
  const libraryId = useId();
  const [items, setItems] = useState<Item[]>([]);
  const [croppingKey, setCroppingKey] = useState<number | null>(null);
  const nextKey = useRef(0);
  const inFlightKeys = useRef<Set<number>>(new Set());
  const toastedOnce = useRef(false);

  // Revoke all remaining blob URLs on unmount.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);
  useEffect(() => () => itemsRef.current.forEach(revokeItemUrls), []);

  function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const added: Item[] = Array.from(files).map((file) => {
      const url = URL.createObjectURL(file);
      return {
        key: nextKey.current++,
        originalFile: file,
        originalUrl: url,
        file,
        previewUrl: url,
        cropped: false,
        status: "staged",
      };
    });
    setItems((prev) => [...prev, ...added]);
  }

  function removeItem(key: number) {
    setItems((prev) => {
      const target = prev.find((i) => i.key === key);
      if (target) revokeItemUrls(target);
      return prev.filter((i) => i.key !== key);
    });
    if (croppingKey === key) setCroppingKey(null);
  }

  function clearStaged() {
    setItems((prev) => {
      for (const i of prev) {
        if (i.status === "staged") revokeItemUrls(i);
      }
      return prev.filter((i) => i.status !== "staged");
    });
    setCroppingKey(null);
  }

  function handleCropConfirm(key: number, blob: Blob) {
    const croppedFile = new File([blob], "garment.jpg", { type: blob.type || "image/jpeg" });
    const nextUrl = URL.createObjectURL(croppedFile);
    setItems((prev) =>
      prev.map((i) => {
        if (i.key !== key) return i;
        if (i.previewUrl !== i.originalUrl) URL.revokeObjectURL(i.previewUrl);
        return { ...i, file: croppedFile, previewUrl: nextUrl, cropped: true };
      }),
    );
    setCroppingKey(null);
  }

  function startLabeling() {
    setItems((prev) => prev.map((i) => (i.status === "staged" ? { ...i, status: "waiting", error: undefined } : i)));
  }

  function retryFailed() {
    setItems((prev) => prev.map((i) => (i.status === "error" ? { ...i, status: "waiting", error: undefined } : i)));
  }

  // Upload up to MAX_CONCURRENT_UPLOADS waiting items in parallel once the user explicitly starts labeling.
  useEffect(() => {
    const slots = MAX_CONCURRENT_UPLOADS - inFlightKeys.current.size;
    if (slots <= 0) return;
    const batch = items
      .filter((i) => i.status === "waiting" && !inFlightKeys.current.has(i.key))
      .slice(0, slots);
    if (batch.length === 0) return;

    const batchKeys = new Set(batch.map((i) => i.key));
    for (const k of batchKeys) inFlightKeys.current.add(k);
    setItems((prev) => prev.map((i) => (batchKeys.has(i.key) ? { ...i, status: "uploading" } : i)));

    for (const item of batch) {
      const set = (patch: Partial<Item>) =>
        setItems((prev) => prev.map((i) => (i.key === item.key ? { ...i, ...patch } : i)));

      (async () => {
        try {
          const image = await downscaleForAI(item.file);
          const fd = new FormData();
          fd.set("image", image, "garment.jpg");
          const res = await uploadGarmentPhotoAction(fd);
          if (!res.ok) throw new Error(res.error);
          set({ status: "done" });
          notifyDraftsChanged();
          if (!toastedOnce.current) {
            toastedOnce.current = true;
            showToast({
              message: t.add.toastLabeling,
              href: "/closet",
              actionLabel: t.nav.closet,
            });
          }
        } catch (err) {
          set({
            status: "error",
            error: err instanceof Error ? err.message : t.add.uploadFailed,
          });
        } finally {
          inFlightKeys.current.delete(item.key);
          // Re-check queue for any remaining waiting items.
          setItems((prev) => [...prev]);
        }
      })();
    }
  }, [items, t]);

  const staged = items.filter((i) => i.status === "staged").length;
  const done = items.filter((i) => i.status === "done").length;
  const failed = items.filter((i) => i.status === "error").length;
  const pending = items.filter((i) => i.status === "waiting" || i.status === "uploading").length;
  const croppingItem = croppingKey !== null ? (items.find((i) => i.key === croppingKey) ?? null) : null;

  return (
    <div className="space-y-5">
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
            addFiles(e.target.files);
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
          multiple
          className="sr-only"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {items.length === 0 ? (
        <div className="flex aspect-[4/3] max-h-[40dvh] w-full items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-8 text-center text-sm text-muted">
          {t.add.emptyHint}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            <p>
              {staged > 0 ? t.add.stagedSummary(staged) : ""}
              {staged > 0 && (pending > 0 || done > 0) ? " · " : ""}
              {pending > 0 ? t.add.uploading(pending) : ""}
              {done > 0 ? t.add.sent(done) : ""}
            </p>
            {staged > 1 && (
              <button
                type="button"
                onClick={clearStaged}
                className="shrink-0 font-medium underline underline-offset-4 active:opacity-70"
              >
                {t.add.clearStaged}
              </button>
            )}
          </div>

          <ul className="grid grid-cols-2 gap-2.5">
            {items.map((i) => {
              const editable = i.status === "staged" || i.status === "error";
              return (
                <li
                  key={i.key}
                  className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                  <img src={i.previewUrl} alt="" className="size-full object-cover" />

                  {editable && (
                    <button
                      type="button"
                      aria-label={t.add.removePhoto}
                      onClick={() => removeItem(i.key)}
                      className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-black/70 text-xs font-semibold text-white backdrop-blur-sm active:opacity-80"
                    >
                      ✕
                    </button>
                  )}

                  {i.status === "staged" ? (
                    <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1.5">
                      {i.cropped ? (
                        <span className="rounded-full bg-emerald-700/90 px-2 py-1 text-[10px] font-semibold text-white">
                          {t.add.cropped}
                        </span>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => setCroppingKey(i.key)}
                        className="min-h-8 rounded-full bg-black/75 px-3 text-xs font-semibold text-white backdrop-blur-sm active:opacity-80"
                      >
                        {t.add.crop}
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`absolute inset-x-2 bottom-2 rounded-full px-2.5 py-1 text-center text-[11px] font-medium ${
                        i.status === "error"
                          ? "bg-red-700 text-white"
                          : i.status === "done"
                            ? "bg-emerald-700 text-white"
                            : "bg-black/65 text-white"
                      }`}
                      title={i.error}
                    >
                      {t.add.status[i.status]}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>

          {failed > 0 && (
            <div className="space-y-2">
              <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
                {items.find((i) => i.status === "error")?.error} {t.add.retryHint}
              </p>
              <button
                type="button"
                onClick={retryFailed}
                className="min-h-11 w-full rounded-xl border border-border bg-surface text-sm font-semibold active:opacity-80"
              >
                {t.add.retryFailed(failed)}
              </button>
            </div>
          )}

          {staged > 0 && (
            <button
              type="button"
              onClick={startLabeling}
              className="min-h-12 w-full rounded-xl bg-foreground text-sm font-semibold text-background active:opacity-90"
            >
              {t.add.startLabeling(staged)}
            </button>
          )}

          {pending > 0 ? (
            <p className="rounded-xl bg-surface px-3.5 py-3 text-center text-sm text-muted">
              {t.add.keepOpen}
            </p>
          ) : done > 0 ? (
            <Link
              href="/closet"
              className={`flex min-h-12 w-full items-center justify-center rounded-xl text-sm font-semibold ${
                staged > 0
                  ? "border border-border bg-surface text-foreground"
                  : "bg-foreground text-background"
              }`}
            >
              {t.add.goToCloset}
            </Link>
          ) : null}
        </>
      )}

      {croppingItem && (
        <ImageCropperModal
          src={croppingItem.originalUrl}
          sourceBlob={croppingItem.originalFile}
          onCancel={() => setCroppingKey(null)}
          onConfirm={(blob) => handleCropConfirm(croppingItem.key, blob)}
        />
      )}
    </div>
  );
}
