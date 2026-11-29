import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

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
      <p className="mt-4 text-xs text-muted">Editing arrives with Supabase wiring (Phase 1 · Step 4).</p>
    </>
  );
}
