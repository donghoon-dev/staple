import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PhotoCapture } from "@/components/photo-capture";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).check.title };
}

const VERDICT_STYLES = [
  "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300",
  "bg-amber-500/10 text-amber-800 dark:text-amber-300",
  "bg-rose-600/10 text-rose-800 dark:text-rose-300",
];

export default async function CheckPage() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t.check.eyebrow} title={t.check.title} description={t.check.description} />

      <PhotoCapture hint={t.check.hint} />

      <section className="mt-6">
        <h2 className="mb-3 text-sm font-medium text-muted">{t.check.youGet}</h2>
        <div className="grid grid-cols-3 gap-2">
          {t.check.verdicts.map((v, i) => (
            <div key={v.label} className={`rounded-xl px-3 py-3 ${VERDICT_STYLES[i]}`}>
              <p className="text-sm font-semibold">{v.label}</p>
              <p className="mt-0.5 text-[11px] leading-snug opacity-80">{v.note}</p>
            </div>
          ))}
        </div>
        <ul className="mt-4 space-y-1.5 text-sm text-muted">
          {t.check.bullets.map((b) => (
            <li key={b}>• {b}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
