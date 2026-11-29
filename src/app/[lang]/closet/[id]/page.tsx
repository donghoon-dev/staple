import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { getSlotsFor } from "@/data/essentials-matrix";
import { colorName, slotText } from "@/data/essentials-matrix.ko";
import { getLocale, getT } from "@/i18n/server";
import { getGarment, getProfile, signImageUrls } from "@/server/data";
import { DeleteGarment } from "./delete-garment";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).garment.metaTitle };
}

export default async function GarmentPage({ params }: PageProps<"/[lang]/closet/[id]">) {
  const t = await getT();
  return (
    <>
      <BackLink href="/closet" label={t.closet.title} />
      <Suspense fallback={<div className="aspect-[3/4] animate-pulse rounded-2xl bg-surface" />}>
        <GarmentDetail params={params} />
      </Suspense>
    </>
  );
}

async function GarmentDetail({ params }: { params: PageProps<"/[lang]/closet/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [garment, profile, t, locale] = await Promise.all([getGarment(id), getProfile(), getT(), getLocale()]);
  if (!garment) notFound();
  const urls = await signImageUrls([garment.imagePath]);
  const slot = profile ? getSlotsFor(profile.gender).find((s) => s.id === garment.essentialSlotId) : undefined;
  const e = t.enums;

  const rows: [string, string][] = [
    [t.garment.category, `${e.category[garment.categoryMajor]} · ${garment.categoryMinor}`],
    [
      t.garment.slot,
      garment.essentialSlotId
        ? `${garment.essentialSlotId}${slot ? ` · ${slotText(slot, locale).item}` : ""}`
        : t.common.none,
    ],
    [
      t.garment.color,
      `${[garment.colors.primary, ...garment.colors.secondary].map((c) => colorName(c, locale)).join(", ")} · ${e.tone[garment.colors.tone]}`,
    ],
    [t.garment.material, garment.material],
    [t.garment.weight, e.weight[garment.weightLevel]],
    [t.garment.seasons, garment.seasons.map((s) => e.season[s]).join(", ")],
    [t.garment.fit, e.fit[garment.fit]],
    [t.garment.role, e.role[garment.role]],
  ];

  return (
    <article className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        {urls[garment.imagePath] ? (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
          <img src={urls[garment.imagePath]} alt={garment.title} className="max-h-[60dvh] w-full object-contain" />
        ) : (
          <div className="flex aspect-[4/3] items-center justify-center text-sm text-muted">
            {t.common.photoUnavailable}
          </div>
        )}
      </div>
      <h1 className="text-2xl font-semibold tracking-tight">{garment.title}</h1>
      <dl className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {rows.map(([k, v]) => (
          <div key={k} className="flex min-h-12 items-start justify-between gap-4 px-4 py-3">
            <dt className="shrink-0 text-sm text-muted">{k}</dt>
            <dd className="text-right text-sm">{v}</dd>
          </div>
        ))}
      </dl>
      {garment.memo && <p className="rounded-2xl bg-surface px-4 py-3 text-sm text-muted">{garment.memo}</p>}
      <DeleteGarment id={garment.id} />
    </article>
  );
}
