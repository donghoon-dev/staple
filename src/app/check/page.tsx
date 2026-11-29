import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { PhotoCapture } from "@/components/photo-capture";

export const metadata: Metadata = { title: "Buy or Pass" };

const VERDICTS = [
  { label: "Strong Buy", note: "Fills a staple gap", className: "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300" },
  { label: "Conditional", note: "Works with caveats", className: "bg-amber-500/10 text-amber-800 dark:text-amber-300" },
  { label: "Pass", note: "Duplicate / low fit", className: "bg-rose-600/10 text-rose-800 dark:text-rose-300" },
];

export default function CheckPage() {
  return (
    <>
      <PageHeader
        eyebrow="Fitting room"
        title="Buy or Pass"
        description="Snap the item or a shop screenshot. Staple checks it against everything you already own."
      />

      <PhotoCapture hint="Photograph the item on the hanger, the fabric label, or upload a product screenshot." />

      <section className="mt-6">
        <h2 className="mb-3 text-sm font-medium text-muted">You&apos;ll get</h2>
        <div className="grid grid-cols-3 gap-2">
          {VERDICTS.map((v) => (
            <div key={v.label} className={`rounded-xl px-3 py-3 ${v.className}`}>
              <p className="text-sm font-semibold">{v.label}</p>
              <p className="mt-0.5 text-[11px] leading-snug opacity-80">{v.note}</p>
            </div>
          ))}
        </div>
        <ul className="mt-4 space-y-1.5 text-sm text-muted">
          <li>• Overlap check against your closet</li>
          <li>• 2–3 outfits using pieces you already own</li>
          <li>• Fabric &amp; silhouette fit for your body profile</li>
        </ul>
      </section>
    </>
  );
}
