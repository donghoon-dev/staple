import Link from "next/link";

/** Shown where a feature needs the profile (gender matrix) before it can work. */
export function ProfileRequired({ next, reason }: { next: string; reason: string }) {
  return (
    <section className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center">
      <p className="text-base font-medium">Set up your profile first</p>
      <p className="mt-1.5 max-w-xs text-sm text-muted">{reason}</p>
      <Link
        href={`/profile?next=${encodeURIComponent(next)}`}
        className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-accent px-6 text-sm font-semibold text-accent-foreground"
      >
        Set up profile
      </Link>
    </section>
  );
}
