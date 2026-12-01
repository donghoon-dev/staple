"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { GarmentMetaFields } from "@/components/garment-meta-fields";
import { ImageCropperModal } from "@/components/image-cropper";
import { LabelReview } from "@/components/label-review";
import { showToast } from "@/components/toast";
import { colorName } from "@/data/essentials-matrix.ko";
import { effectiveSlotText, findEffectiveSlot } from "@/domain/matrix";
import {
  categoryHasFitAndWeight,
  GarmentLabelSchema,
  type Garment,
  type GarmentLabel,
  type Gender,
  type MatrixOverlay,
  type Outfit,
} from "@/domain/schemas";
import { useLocale, useT } from "@/i18n/client";
import { FULL_CROP } from "@/lib/downscale-image";
import {
  relabelGarmentAction,
  replaceGarmentPhotoAction,
  setGarmentArchivedAction,
  updateGarmentAction,
} from "../actions";
import { DeleteGarment } from "./delete-garment";

function toEditableLabel(g: Garment): GarmentLabel {
  return {
    title: g.title,
    categoryMajor: g.categoryMajor,
    categoryMinor: g.categoryMinor,
    essentialSlotId: g.essentialSlotId,
    colors: {
      primary: g.colors.primary,
      secondary: [...g.colors.secondary],
      tone: g.colors.tone,
    },
    material: g.material,
    weightLevel: g.weightLevel,
    seasons: [...g.seasons],
    fit: g.fit,
    role: g.role,
  };
}

export function GarmentDetailClient({
  initialGarment,
  imageUrl: initialImageUrl,
  gender,
  overlay,
  includedOutfits = [],
}: {
  initialGarment: Garment;
  imageUrl: string | null;
  gender: Gender;
  overlay?: MatrixOverlay;
  includedOutfits?: readonly Outfit[];
}) {
  const t = useT();
  const locale = useLocale();
  const e = t.enums;
  const replacePhotoId = useId();

  const [garment, setGarment] = useState<Garment>(initialGarment);
  const [imageUrl, setImageUrl] = useState<string | null>(initialImageUrl);
  const [editing, setEditing] = useState(false);
  const [cropping, setCropping] = useState(false);
  const [replacementPhoto, setReplacementPhoto] = useState<{ file: File; url: string } | null>(null);
  const [photoReplacedBanner, setPhotoReplacedBanner] = useState(false);
  const [labelVersion, setLabelVersion] = useState(0);
  const [relabelProvider, setRelabelProvider] = useState<string | undefined>(undefined);
  const [draftLabel, setDraftLabel] = useState<GarmentLabel>(() => toEditableLabel(initialGarment));
  const [draftPrice, setDraftPrice] = useState<string>(initialGarment.price ?? "");
  const [draftPurchasedOn, setDraftPurchasedOn] = useState<string>(initialGarment.purchasedOn ?? "");
  const [draftMemo, setDraftMemo] = useState<string>(initialGarment.memo ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [relabeling, startRelabel] = useTransition();
  const [archiving, startArchive] = useTransition();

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

  const valid = GarmentLabelSchema.safeParse(draftLabel).success;
  const isArchived = garment.archivedAt !== null;
  const slot = garment.essentialSlotId
    ? findEffectiveSlot(garment.essentialSlotId, gender, overlay)
    : null;

  function startEdit() {
    setDraftLabel(toEditableLabel(garment));
    setDraftPrice(garment.price ?? "");
    setDraftPurchasedOn(garment.purchasedOn ?? "");
    setDraftMemo(garment.memo ?? "");
    setRelabelProvider(undefined);
    setLabelVersion((v) => v + 1);
    setError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setError(null);
    setRelabelProvider(undefined);
    setEditing(false);
  }

  function handleSave(ev: React.FormEvent) {
    ev.preventDefault();
    if (!valid) return;
    setError(null);
    startSave(async () => {
      const res = await updateGarmentAction(garment.id, JSON.stringify(draftLabel), {
        memo: draftMemo,
        price: draftPrice,
        purchasedOn: draftPurchasedOn,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setGarment(res.garment);
      setEditing(false);
      setRelabelProvider(undefined);
      setPhotoReplacedBanner(false);
      showToast({ message: t.garment.saved });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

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
    const res = await replaceGarmentPhotoAction(garment.id, fd);
    if (!res.ok) throw new Error(res.error);
    setImageUrl(res.imageUrl);
    setGarment((prev) => ({ ...prev, imagePath: res.imagePath }));
    setCropping(false);
    setReplacementPhoto(null);
    if (isReplace) {
      setPhotoReplacedBanner(true);
      showToast({ message: t.garment.photoReplaced });
    } else {
      showToast({ message: t.garment.photoUpdated });
    }
  }

  function handleRelabel() {
    if (relabeling || saving) return;
    setError(null);
    const memoHint = editing ? draftMemo : (garment.memo ?? "");
    startRelabel(async () => {
      const res = await relabelGarmentAction(garment.id, memoHint);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      if (!editing) {
        setDraftPrice(garment.price ?? "");
        setDraftPurchasedOn(garment.purchasedOn ?? "");
        setDraftMemo(garment.memo ?? "");
        setEditing(true);
      }
      setDraftLabel(res.label);
      setRelabelProvider(res.provider);
      setLabelVersion((v) => v + 1);
      setPhotoReplacedBanner(false);
      showToast({ message: t.garment.relabelApplied });
    });
  }

  function handleToggleArchive(nextArchived: boolean) {
    if (archiving) return;
    setError(null);
    startArchive(async () => {
      const res = await setGarmentArchivedAction(garment.id, nextArchived);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setGarment(res.garment);
      showToast({ message: nextArchived ? t.garment.archivedToast : t.garment.restoredToast });
    });
  }

  const showFitAndWeight = categoryHasFitAndWeight(garment.categoryMajor);
  const rows: [string, string][] = [
    [t.garment.category, `${e.category[garment.categoryMajor]} · ${garment.categoryMinor}`],
    [
      t.garment.slot,
      garment.essentialSlotId
        ? `${garment.essentialSlotId}${slot ? ` · ${effectiveSlotText(slot, locale).item}` : ""}`
        : t.common.none,
    ],
    [
      t.garment.color,
      `${[garment.colors.primary, ...garment.colors.secondary].map((c) => colorName(c, locale)).join(", ")} · ${e.tone[garment.colors.tone]}`,
    ],
    [t.garment.material, garment.material],
  ];
  if (showFitAndWeight && garment.weightLevel) rows.push([t.garment.weight, e.weight[garment.weightLevel]]);
  rows.push([t.garment.seasons, garment.seasons.map((s) => e.season[s]).join(", ")]);
  if (showFitAndWeight && garment.fit) rows.push([t.garment.fit, e.fit[garment.fit]]);
  rows.push([t.garment.role, e.role[garment.role]]);
  if (garment.price) rows.push([t.garment.price, garment.price]);
  if (garment.purchasedOn) rows.push([t.garment.purchasedOn, garment.purchasedOn]);

  return (
    <article className="space-y-5">
      {isArchived && (
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
          <p className="text-xs leading-relaxed text-muted">{t.garment.archivedBanner}</p>
          <button
            type="button"
            disabled={archiving}
            onClick={() => handleToggleArchive(false)}
            className="min-h-9 shrink-0 rounded-xl bg-foreground px-3.5 text-xs font-semibold text-background active:opacity-90 disabled:opacity-50"
          >
            {archiving ? t.garment.restoring : t.garment.restore}
          </button>
        </section>
      )}

      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
          <img
            src={imageUrl}
            alt={garment.title}
            className={`${editing ? "max-h-[40dvh]" : "max-h-[60dvh]"} w-full object-contain`}
          />
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center text-sm text-muted">
            {t.common.photoUnavailable}
          </div>
        )}
        <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
          <label
            htmlFor={replacePhotoId}
            className="inline-flex min-h-9 cursor-pointer items-center rounded-full bg-black/75 px-3.5 text-xs font-semibold text-white backdrop-blur-sm active:opacity-80"
          >
            {t.garment.changePhoto}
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
              {t.garment.cropPhoto}
            </button>
          )}
        </div>
      </div>

      {photoReplacedBanner && !editing && (
        <section className="flex items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-surface px-4 py-3">
          <p className="text-xs leading-relaxed text-muted">{t.garment.photoReplacedRelabelHint}</p>
          <button
            type="button"
            disabled={relabeling}
            onClick={handleRelabel}
            className="min-h-9 shrink-0 rounded-xl bg-foreground px-3.5 text-xs font-semibold text-background active:opacity-90 disabled:opacity-50"
          >
            {relabeling ? t.garment.relabeling : t.garment.relabel}
          </button>
        </section>
      )}

      {error && !editing && (
        <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
          {error}
        </p>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              disabled={relabeling || saving}
              onClick={handleRelabel}
              className="min-h-9 rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold active:opacity-80 disabled:opacity-40"
            >
              {relabeling ? t.garment.relabeling : t.garment.relabel}
            </button>
          </div>

          <LabelReview
            key={`${garment.id}:${labelVersion}`}
            label={draftLabel}
            gender={gender}
            overlay={overlay}
            provider={relabelProvider}
            heading={t.garment.editTitle}
            onChange={setDraftLabel}
          />

          <GarmentMetaFields
            price={draftPrice}
            purchasedOn={draftPurchasedOn}
            memo={draftMemo}
            onPriceChange={setDraftPrice}
            onPurchasedOnChange={setDraftPurchasedOn}
            onMemoChange={setDraftMemo}
          />

          {error && (
            <p role="alert" className="rounded-xl bg-red-600/10 px-3.5 py-3 text-sm text-red-800 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={saving || relabeling}
              onClick={cancelEdit}
              className="min-h-12 rounded-xl border border-border bg-surface text-sm font-semibold active:opacity-80 disabled:opacity-40"
            >
              {t.garment.cancel}
            </button>
            <button
              type="submit"
              disabled={!valid || saving || relabeling}
              className="min-h-12 rounded-xl bg-foreground text-sm font-semibold text-background active:opacity-90 disabled:opacity-40"
            >
              {saving ? t.common.saving : valid ? t.garment.saveChanges : t.review.fixToSave}
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{garment.title}</h1>
            <button
              type="button"
              onClick={startEdit}
              className="min-h-10 shrink-0 rounded-xl border border-border bg-surface px-3.5 text-sm font-medium active:opacity-80"
            >
              {t.garment.edit}
            </button>
          </div>

          <dl className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {rows.map(([k, v]) => (
              <div key={k} className="flex min-h-12 items-start justify-between gap-4 px-4 py-3">
                <dt className="shrink-0 text-sm text-muted">{k}</dt>
                <dd className="text-right text-sm">{v}</dd>
              </div>
            ))}
          </dl>

          {garment.memo && <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted">{garment.memo}</p>}

          {includedOutfits.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-xs font-semibold text-muted">
                {t.garment.includedLooksTitle(includedOutfits.length)}
              </h2>
              <ul className="space-y-1.5">
                {includedOutfits.map((outfit) => (
                  <li key={outfit.id}>
                    <Link
                      href={`/closet?tab=looks&edit=${encodeURIComponent(outfit.id)}`}
                      className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 active:opacity-80"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{outfit.name}</p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {e.occasion[outfit.occasion]} · {outfit.seasons.map((s) => e.season[s]).join(", ")}
                        </p>
                      </div>
                      <span aria-hidden className="shrink-0 text-xs text-muted">
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!isArchived && (
            <Link
              href={`/closet?tab=looks&ai=1&anchor=${encodeURIComponent(garment.id)}`}
              className="flex min-h-12 w-full items-center justify-center rounded-xl border border-border bg-surface text-sm font-semibold active:opacity-80"
            >
              {t.garment.buildLookCta}
            </Link>
          )}

          {!isArchived && (
            <button
              type="button"
              disabled={archiving}
              onClick={() => handleToggleArchive(true)}
              className="min-h-12 w-full rounded-xl border border-border bg-surface text-sm font-medium text-muted active:opacity-80 disabled:opacity-50"
            >
              {archiving ? t.garment.archiving : t.garment.archive}
            </button>
          )}

          <DeleteGarment id={garment.id} outfitCount={includedOutfits.length} />
        </>
      )}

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
    </article>
  );
}
