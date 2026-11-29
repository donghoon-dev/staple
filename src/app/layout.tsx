import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import { DraftWatcher } from "@/components/draft-watcher";
import { ToastHost } from "@/components/toast";
import "./globals.css";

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

export const metadata: Metadata = {
  title: { default: "Staple", template: "%s · Staple" },
  description:
    "Mobile-first wardrobe director: fundamentals before individuality.",
  applicationName: "Staple",
  appleWebApp: {
    capable: true,
    title: "Staple",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f4ee" },
    { media: "(prefers-color-scheme: dark)", color: "#141311" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background text-foreground">
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
          <main className="flex-1 px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)]">
            {children}
          </main>
        </div>
        <Suspense fallback={null}>
          <BottomNav />
          <DraftWatcher />
        </Suspense>
        <ToastHost />
      </body>
    </html>
  );
}
