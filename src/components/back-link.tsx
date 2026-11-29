import Link from "next/link";

/** Small "← Label" link for secondary pages reached from a tab. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-muted active:bg-surface"
    >
      <span aria-hidden>←</span>
      <span>{label}</span>
    </Link>
  );
}
