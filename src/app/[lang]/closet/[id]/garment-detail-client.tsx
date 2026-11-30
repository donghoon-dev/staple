"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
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
} from "@/domain/schemas";
import { useLocale, useT } from "@/i18n/client";
import { replaceGarmentPhotoAction, updateGarmentAction } from "../actions";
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
}: {
  initialGarment: Garment;
  imageUrl: string | null;
  gender: Gender;
  overlay?: MatrixOverlay;
}) {
  const t = useT();
  const locale = useLocale();
  const e = t.enums;

  const [garment, setGarment] = useState<Garment>(initialGarment);
  const [imageUrl, setImageUrl] = useState<string | null>(initialImageUrl);
  const [editing, setEditing] = useState(false);
  const [cropping, setCropping] = useState(false);
  const [draftLabel, setDraftLabel] = useState<GarmentLabel>(() => toEditableLabel(initialGarment));
  const [draftPrice, setDraftPrice] = useState<string>(initialGarment.price ?? "");
  const [draftPurchasedOn, setDraftPurchasedOn] = useState<string>(initialGarment.purchasedOn ?? "");
  const [draftMemo, setDraftMemo] = useState<string>(initialGarment.memo ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, startTransition] = useTransition();

  const valid = GarmentLabelSchema.safeParse(draftLabel).success;
  const slot = garment.essentialSlotId
    ? findEffectiveSlot(garment.essentialSlotId, gender, overlay)
    : null;

  function startEdit() {
    setDraftLabel(toEditableLabel(garment));
    setDraftPrice(garment.price ?? "");
    setDraftPurchasedOn(garment.purchasedOn ?? "");
    setDraftMemo(garment.memo ?? "");
    setError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setError(null);
    setEditing(false);
  }

  function handleSave(ev: React.FormEvent) {
    ev.preventDefault();
    if (!valid) return;
    setError(null);
    startTransition(async () => {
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
      showToast({ message: t.garment.saved });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  async function handleCropConfirm(blob: Blob) {
    const fd = new FormData();
    fd.set("image", blob, "garment.jpg");
    const res = await replaceGarmentPhotoAction(garment.id, fd);
    if (!res.ok) throw new Error(res.error);
    setImageUrl(res.imageUrl);
    setGarment((prev) => ({ ...prev, imagePath: res.imagePath }));
    setCropping(false);
    showToast({ message: t.garment.photoUpdated });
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
      <div className="relative overflow-hidden rounded-2xl border border-border bg-surface">
        {imageUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage */}
            <img
              src={imageUrl}
              alt={garment.title}
              className={`${editing ? "max-h-[40dvh]" : "max-h-[60dvh]"} w-full object-contain`}
            />
            <button
              type="button"
              onClick={() => setCropping(true)}
              className="absolute right-2.5 bottom-2.5 min-h-9 rounded-full bg-black/75 px-3.5 text-xs font-semibold text-white backdrop-blur-sm active:opacity-80"
            >
              {t.garment.cropPhoto}
            </button>
          </>
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center text-sm text-muted">
            {t.common.photoUnavailable}
          </div>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4">
          <LabelReview
            key={garment.id}
            label={draftLabel}
            gender={gender}
            overlay={overlay}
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
              disabled={saving}
              onClick={cancelEdit}
              className="min-h-12 rounded-xl border border-border bg-surface text-sm font-semibold active:opacity-80 disabled:opacity-40"
            >
              {t.garment.cancel}
            </button>
            <button
              type="submit"
              disabled={!valid || saving}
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

          <Link
            href={`/closet?tab=looks&ai=1&anchor=${encodeURIComponent(garment.id)}`}
            className="flex min-h-12 w-full items-center justify-center rounded-xl border border-border bg-surface text-sm font-semibold active:opacity-80"
          >
            {t.garment.buildLookCta}
          </Link>

          <DeleteGarment id={garment.id} />
        </>
      )}

      {cropping && imageUrl && (
        <ImageCropperModal src={imageUrl} onCancel={() => setCropping(false)} onConfirm={handleCropConfirm} />
      )}
    </article>
  );
}
