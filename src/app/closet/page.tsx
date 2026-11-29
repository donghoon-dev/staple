import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Closet" };

const FILTERS = ["All", "Outerwear", "Tops", "Bottoms", "Footwear"];

export default function ClosetPage() {
  return (
    <>
      <PageHeader
        eyebrow="Your wardrobe"
        title="Closet"
        description="Everything you own, labeled and mapped to timeless staple slots."
      />

      <div className="no-scrollbar -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1">
        {FILTERS.map((f, i) => (
          <span
            key={f}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${
              i === 0
                ? "border-foreground bg-foreground text-background"
                : "border-border text-muted"
            }`}
          >
            {f}
          </span>
        ))}
      </div>

      <section className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
        <p className="text-base font-medium">Your closet is empty</p>
        <p className="mt-1.5 max-w-xs text-sm text-muted">
          Snap your first garment. Staple will label category, color, fabric, fit, and its staple
          slot for you.
        </p>
        <Link
          href="/add"
          className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-accent px-6 text-sm font-semibold text-accent-foreground"
        >
          Add first garment
        </Link>
      </section>
    </>
  );
}
