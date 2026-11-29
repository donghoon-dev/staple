import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { CURRENT_VERSION } from "@/data/changelog";

export const metadata: Metadata = { title: "Profile" };

const FIELDS = [
  { label: "Essentials matrix", value: "Men's / Women's" },
  { label: "Height & weight", value: "cm · kg" },
  { label: "Body traits", value: "Shoulders, lower body, neck, temperature" },
  { label: "Lifestyle", value: "Business casual → relaxed casual" },
  { label: "Avoid", value: "Fabrics or fits you dislike" },
];

export default function ProfilePage() {
  return (
    <>
      <PageHeader
        eyebrow="Body & lifestyle"
        title="Profile"
        description="The what stays timeless; the how (fit & fabric weight) adapts to you."
      />
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {FIELDS.map((f) => (
          <li key={f.label} className="flex min-h-14 items-center justify-between gap-4 px-4 py-3">
            <span className="shrink-0 text-sm font-medium">{f.label}</span>
            <span className="text-right text-sm text-muted">{f.value}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">Editing arrives in 0.2 with sign-in.</p>

      <h2 className="mt-8 mb-2 text-sm font-medium text-muted">About</h2>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        <AboutLink href="/changelog" label="What's new" value={`v${CURRENT_VERSION}`} />
        <AboutLink href="/privacy" label="Privacy policy" />
      </ul>
    </>
  );
}

function AboutLink({ href, label, value }: { href: string; label: string; value?: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-14 items-center justify-between gap-4 px-4 py-3 active:bg-background">
        <span className="text-sm font-medium">{label}</span>
        <span className="flex items-center gap-2 text-sm text-muted">
          {value}
          <span aria-hidden>›</span>
        </span>
      </Link>
    </li>
  );
}
