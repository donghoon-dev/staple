"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { notifyDraftsChanged } from "@/components/draft-watcher";
import { ImageCropperModal } from "@/components/image-cropper";
import { showToast } from "@/components/toast";
import { downscaleForAI } from "@/lib/downscale-image";
import { useT } from "@/i18n/client";
import { uploadGarmentPhotoAction } from "@/server/draft-actions";

type ItemStatus = "waiting" | "uploading" | "done" | "error";
interface Item {
  key: number;
  file: File;
  previewUrl: string;
  status: ItemStatus;
  error?: string;
}

/**
 * Pick several photos (or shoot one after another). Each is downscaled and uploaded in order;
 * labeling continues on the server, so the user can leave this screen at any time (ADR 0011).
 */
export function AddPhotos() {
  const t = useT();
  const cameraId = useId();
  const libraryId = useId();
  const cropInputId = useId();
  const [items, setItems] = useState<Item[]>([]);
  const [cropDraft, setCropDraft] = useState<{ file: File; url: string } | null>(null);
  const nextKey = useRef(0);
  const busy = useRef(false);
  const toastedOnce = useRef(false);

  // Revoke previews on unmount.
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items, t]);
  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.previewUrl)), []);
  useEffect(() => {
    if (!cropDraft) return;
    return () => URL.revokeObjectURL(cropDraft.url);
  }, [cropDraft]);

  function addFiles(files: File[]) {
    if (!files.length) return;
    const added = files.map((file) => ({
      key: nextKey.current++,
      file,
      previewUrl: URL.createObjectURL(file),
      status: "waiting" as const,
    }));
    setItems((prev) => [...prev, ...added]);
  }

  function add(files: FileList | null) {
    if (!files?.length) return;
    addFiles(Array.from(files));
  }

  function openCropPicker(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setCropDraft({ file, url: URL.createObjectURL(file) });
  }

  // Upload one waiting item at a time.
  useEffect(() => {
    if (busy.current) return;
    const item = items.find((i) => i.status === "waiting");
    if (!item) return;
    busy.current = true;
    const set = (patch: Partial<Item>) =>
      setItems((prev) => prev.map((i) => (i.key === item.key ? { ...i, ...patch } : i)));
    set({ status: "uploading" });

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
        busy.current = false;
        // Trigger the effect again for the next waiting item.
        setItems((prev) => [...prev]);
      }
    })();
  }, [items, t]);

  const done = items.filter((i) => i.status === "done").length;
  const pending = items.filter((i) => i.status === "waiting" || i.status === "uploading").length;

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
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
              add(e.target.files);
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
              add(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <label
          htmlFor={cropInputId}
          className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-medium text-muted active:opacity-80"
        >
          {t.add.cropAndAdd}
        </label>
        <input
          id={cropInputId}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            openCropPicker(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {cropDraft && (
        <ImageCropperModal
          src={cropDraft.url}
          sourceBlob={cropDraft.file}
          onCancel={() => setCropDraft(null)}
          onConfirm={(blob) => {
            const cropped = new File([blob], "garment.jpg", { type: blob.type || "image/jpeg" });
            setCropDraft(null);
            addFiles([cropped]);
          }}
        />
      )}

      {items.length === 0 ? (
        <div className="flex aspect-[4/3] max-h-[40dvh] w-full items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-8 text-center text-sm text-muted">
          {t.add.emptyHint}
        </div>
      ) : (
        <>
          <p className="text-sm text-muted">
            {pending > 0 ? t.add.uploading(pending) : ""}
            {done > 0 ? t.add.sent(done) : ""}
          </p>
          <ul className="grid grid-cols-3 gap-2">
            {items.map((i) => (
              <li
                key={i.key}
                className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img src={i.previewUrl} alt="" className="size-full object-cover" />
                <span
                  className={`absolute inset-x-1 bottom-1 rounded-full px-2 py-0.5 text-center text-[10px] font-medium ${
                    i.status === "error"
                      ? "bg-red-700 text-white"
                      : i.status === "done"
                        ? "bg-emerald-700 text-white"
                        : "bg-black/60 text-white"
                  }`}
                  title={i.error}
                >
                  {t.add.status[i.status]}
                </span>
              </li>
            ))}
          </ul>
          {items.some((i) => i.status === "error") && (
            <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
              {items.find((i) => i.status === "error")?.error} {t.add.retryHint}
            </p>
          )}
          {pending > 0 ? (
            <p className="rounded-xl bg-surface px-3.5 py-3 text-center text-sm text-muted">
              {t.add.keepOpen}
            </p>
          ) : (
            <Link
              href="/closet"
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-foreground text-sm font-semibold text-background"
            >
              {t.add.goToCloset}
            </Link>
          )}
        </>
      )}
    </div>
  );
}
