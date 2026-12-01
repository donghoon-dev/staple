"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { GarmentMetaFields } from "@/components/garment-meta-fields";
import { ImageCropperModal } from "@/components/image-cropper";
import { LabelReview } from "@/components/label-review";
import { showToast } from "@/components/toast";
import { GarmentLabelSchema, type GarmentLabel, type Gender, type MatrixOverlay } from "@/domain/schemas";
import type { Dict } from "@/i18n";
import { useT } from "@/i18n/client";
import { FULL_CROP } from "@/lib/downscale-image";
import {
  confirmDraftAction,
  discardDraftAction,
  relabelDraftAction,
  replaceDraftPhotoAction,
} from "@/server/draft-actions";
import type { DraftStatus } from "@/server/rows";

export function ReviewDraft(props: {
  id: string;
  status: DraftStatus;
  label: GarmentLabel | null;
  provider: string | null;
  error: string | null;
  memo: string;
  gender: Gender;
  overlay?: MatrixOverlay;
  imageUrl: string | null;
}) {
  const t = useT();
  const replacePhotoId = useId();
  const [imageUrl, setImageUrl] = useState(props.imageUrl);
  const [cropping, setCropping] = useState(false);
  const [replacementPhoto, setReplacementPhoto] = useState<{ file: File; url: string } | null>(null);
  const [label, setLabel] = useState(props.label);
  const [price, setPrice] = useState("");
  const [purchasedOn, setPurchasedOn] = useState("");
  const [memo, setMemo] = useState(props.memo);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const valid = label ? GarmentLabelSchema.safeParse(label).success : false;
  const busy = props.status === "queued" || props.status === "labeling";

  const replacementUrlRef = useRef<string | null>(null);
  useEffect(() => {
    const prev = replacementUrlRef.current;
    const next = replacementPhoto?.url ?? null;
    replacementUrlRef.current = next;
    if (prev && prev !== next) URL.revokeObjectURL(prev);
  }, [replacementPhoto]);
  useEffect(
    () => () => {
      if (replacementUrlRef.current) URL.revokeObjectURL(replacementUrlRef.current);
    },
    [],
  );

  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      setError(null);
      const res = (await fn()) as { ok: false; error: string } | undefined;
      if (res && !res.ok) setError(res.error);
    });

  function handlePickReplacement(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(null);
    setReplacementPhoto({ file, url: URL.createObjectURL(file) });
  }

  async function handleCropConfirm(blob: Blob) {
    const isReplace = replacementPhoto !== null;
    const fd = new FormData();
    fd.set("image", blob, "garment.jpg");
    const res = await replaceDraftPhotoAction(props.id, fd);
    if (!res.ok) throw new Error(res.error);
    setImageUrl(res.imageUrl);
    setCropping(false);
    setReplacementPhoto(null);
    showToast({ message: isReplace ? t.review.photoReplaced : t.review.photoCropped });
  }

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface">
        {imageUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage */}
            <img src={imageUrl} alt={t.review.photoAlt} className="max-h-[45dvh] w-full object-contain" />
          </>
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center text-sm text-muted">
            {t.common.photoUnavailable}
          </div>
        )}
        {!busy && (
          <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
            <label
              htmlFor={replacePhotoId}
              className="inline-flex min-h-9 cursor-pointer items-center rounded-full bg-black/75 px-3.5 text-xs font-semibold text-white backdrop-blur-sm active:opacity-80"
            >
              {t.review.changePhoto}
            </label>
            <input
              id={replacePhotoId}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(ev) => {
                handlePickReplacement(ev.target.files);
                ev.target.value = "";
              }}
            />
            {imageUrl && (
              <button
                type="button"
                onClick={() => setCropping(true)}
                className="min-h-9 rounded-full bg-black/75 px-3.5 text-xs font-semibold text-white backdrop-blur-sm active:opacity-80"
              >
                {t.review.cropPhoto}
              </button>
            )}
          </div>
        )}
      </div>

      {busy && (
        <p className="rounded-xl bg-surface px-3.5 py-3 text-sm text-muted">
          {t.review.stillLabeling}
        </p>
      )}
      {props.status === "failed" && (
        <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
          {labelErrorText(props.error, t)}
        </p>
      )}

      {label && props.status === "ready" && (
        <LabelReview
          label={label}
          gender={props.gender}
          overlay={props.overlay}
          provider={props.provider ?? "ai"}
          onChange={setLabel}
        />
      )}

      <GarmentMetaFields
        price={price}
        purchasedOn={purchasedOn}
        memo={memo}
        memoHelp={t.review.noteHelp}
        onPriceChange={setPrice}
        onPurchasedOnChange={setPurchasedOn}
        onMemoChange={setMemo}
      />

      {error && (
        <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
          {error}
        </p>
      )}

      {props.status === "ready" && (
        <button
          type="button"
          disabled={!valid || pending}
          onClick={() => run(() => confirmDraftAction(props.id, JSON.stringify(label), memo, price, purchasedOn))}
          className="min-h-12 w-full rounded-xl bg-foreground text-sm font-semibold text-background disabled:opacity-40"
        >
          {pending ? t.common.saving : valid ? t.review.save : t.review.fixToSave}
        </button>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={pending || busy}
          onClick={() => run(() => relabelDraftAction(props.id, memo))}
          className="min-h-12 rounded-xl border border-border bg-surface text-sm font-semibold disabled:opacity-40"
        >
          {props.status === "failed" ? t.review.tryAgain : t.review.relabel}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => discardDraftAction(props.id))}
          className="min-h-12 rounded-xl border border-border text-sm font-medium text-red-700 disabled:opacity-40 dark:text-red-300"
        >
          {t.review.discard}
        </button>
      </div>

      {replacementPhoto ? (
        <ImageCropperModal
          src={replacementPhoto.url}
          sourceBlob={replacementPhoto.file}
          initialRect={FULL_CROP}
          onCancel={() => setReplacementPhoto(null)}
          onConfirm={handleCropConfirm}
        />
      ) : (
        cropping &&
        imageUrl && (
          <ImageCropperModal src={imageUrl} onCancel={() => setCropping(false)} onConfirm={handleCropConfirm} />
        )
      )}
    </div>
  );
}

/** Draft errors are stored as AI error codes (ADR 0012); older rows may hold English text. */
function labelErrorText(error: string | null, t: Dict): string {
  if (!error) return t.review.failedFallback;
  return error in t.labelErrors ? t.labelErrors[error as keyof Dict["labelErrors"]] : error;
}
