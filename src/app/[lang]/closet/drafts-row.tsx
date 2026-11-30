import Link from "next/link";
import { ActiveDraftsPing } from "@/components/active-drafts-ping";
import { getT } from "@/i18n/server";
import type { GarmentDraft } from "@/server/rows";

/** "Needs review" strip above the closet grid (ADR 0011). */
export async function DraftsRow({ drafts, urls }: { drafts: GarmentDraft[]; urls: Record<string, string> }) {
  if (drafts.length === 0) return null;
  const t = await getT();
  const ready = drafts.filter((d) => d.status === "ready").length;
  const activeCount = drafts.filter((d) => d.status === "queued" || d.status === "labeling").length;
  const firstReady = drafts.find((d) => d.status === "ready");

  return (
    <section className="mb-6">
      {activeCount > 0 && <ActiveDraftsPing activeCount={activeCount} />}
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold">
          {t.closet.needsReview} <span className="font-normal text-muted">{drafts.length}</span>
        </h2>
        {firstReady && (
          <Link href={`/closet/review/${firstReady.id}`} className="text-sm font-medium underline underline-offset-4">
            {t.closet.reviewCount(ready)}
          </Link>
        )}
      </div>
      <ul className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {drafts.map((d) => {
          const busy = d.status === "queued" || d.status === "labeling";
          const tile = (
            <div className="relative size-24 overflow-hidden rounded-xl border border-border bg-surface">
              {urls[d.imagePath] && (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from private storage
                <img src={urls[d.imagePath]} alt="" className={`size-full object-cover ${busy ? "opacity-60" : ""}`} />
              )}
              {busy && <div className="absolute inset-0 animate-pulse bg-background/30" />}
              <span
                className={`absolute inset-x-1 bottom-1 rounded-full px-1.5 py-0.5 text-center text-[10px] font-medium text-white ${
                  d.status === "ready"
                    ? "bg-accent text-accent-foreground"
                    : d.status === "failed"
                      ? "bg-red-700"
                      : "bg-black/60"
                }`}
              >
                {t.closet.draftStatus[d.status]}
              </span>
            </div>
          );
          return (
            <li key={d.id} className="shrink-0">
              {busy ? tile : <Link href={`/closet/review/${d.id}`}>{tile}</Link>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
