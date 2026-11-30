import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import { DraftWatcher } from "@/components/draft-watcher";
import { ServiceWorkerRegister } from "@/components/sw-register";
import { ToastHost } from "@/components/toast";
import { isLocale, LOCALES } from "@/i18n";
import { I18nProvider } from "@/i18n/client";
import { getT } from "@/i18n/server";
import "../globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Server Actions kick the background labeling worker via after() (ADR 0011); give it room. */
export const maxDuration = 300;

/** Internal locale segment; the proxy rewrites `/closet` → `/<locale>/closet` (ADR 0012). */
export function generateStaticParams() {
  return LOCALES.map((l) => ({ lang: l }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: { default: "Staple", template: "%s · Staple" },
    description: t.meta.description,
    applicationName: "Staple",
    appleWebApp: {
      capable: true,
      title: "Staple",
      statusBarStyle: "default",
    },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f4ee" },
    { media: "(prefers-color-scheme: dark)", color: "#141311" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await lang();
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground">
        <I18nProvider locale={locale}>
          <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
            <main className="flex-1 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)]">
              {children}
            </main>
          </div>
          <Suspense fallback={null}>
            <BottomNav />
            <DraftWatcher />
          </Suspense>
          <ServiceWorkerRegister />
          <ToastHost />
        </I18nProvider>
      </body>
    </html>
  );
}
