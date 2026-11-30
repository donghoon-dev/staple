"use client";

import Link from "next/link";
import { useAppPathname, useT } from "@/i18n/client";
import type { Dict } from "@/i18n";
import type { ReactNode } from "react";

type NavItem = {
  href: string;
  label: keyof Dict["nav"];
  icon: ReactNode;
  primary?: boolean;
};

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/closet",
    label: "closet",
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden {...stroke}>
        <path d="M10.5 6.5a1.5 1.5 0 1 1 1.5 1.5v1.6" />
        <path d="M12 9.6 3.6 15.3c-.7.5-.4 1.7.5 1.7h15.8c.9 0 1.2-1.2.5-1.7L12 9.6Z" />
      </svg>
    ),
  },
  {
    href: "/check",
    label: "check",
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden {...stroke}>
        <path d="M6 8h12l-1 12H7L6 8Z" />
        <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
        <path d="m9.5 14 1.8 1.8 3.4-3.6" />
      </svg>
    ),
  },
  {
    href: "/add",
    label: "add",
    primary: true,
    icon: (
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden {...stroke} strokeWidth={2}>
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
  },
  {
    href: "/gaps",
    label: "gaps",
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden {...stroke}>
        <rect x="4" y="4" width="7" height="7" rx="1.5" />
        <rect x="13" y="4" width="7" height="7" rx="1.5" />
        <rect x="4" y="13" width="7" height="7" rx="1.5" />
        <rect x="13" y="13" width="7" height="7" rx="1.5" strokeDasharray="2.5 2" />
      </svg>
    ),
  },
  {
    href: "/profile",
    label: "profile",
    icon: (
      <svg viewBox="0 0 24 24" className="size-6" aria-hidden {...stroke}>
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
      </svg>
    ),
  },
];

const HIDE_NAV_PATHS = ["/sign-in", "/auth", "/privacy", "/changelog"];

export function BottomNav() {
  const pathname = useAppPathname();
  const t = useT();
  // Signed-out, auth, and standalone info pages have no bottom nav chrome (also avoids signed-out prefetches).
  if (HIDE_NAV_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  return (
    <nav
      aria-label={t.nav.label}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur-md"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 px-2 pt-1.5 pb-[calc(env(safe-area-inset-bottom)+0.375rem)]">
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          if (item.primary) {
            return (
              <li key={item.href} className="flex justify-center">
                <Link
                  href={item.href}
                  aria-label={t.nav[item.label]}
                  aria-current={active ? "page" : undefined}
                  className="-mt-5 flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg shadow-black/15 transition-transform active:scale-95"
                >
                  {item.icon}
                </Link>
              </li>
            );
          }

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-medium transition-colors ${
                  active ? "text-foreground" : "text-muted"
                }`}
              >
                {item.icon}
                <span className="whitespace-nowrap leading-none">{t.nav[item.label]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
