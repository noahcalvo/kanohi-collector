import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { Analytics } from '@vercel/analytics/next';
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { AppAudio } from "./components/AppAudio";
import { BottomNav } from "./components/BottomNav";
import { PlayerEyeSettings } from "./components/PlayerEyes";

const voyanui = localFont({
  src: "../public/fonts/voya-nui.ttf",
  variable: "--font-voya-nui",
  display: "swap",
  preload: true,
  fallback: ["system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: "Kanohi Collector",
  description: "Bionicle Mask Collecting Game",
  applicationName: "Kanohi Collector",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Kanohi Collector",
  },
};

// The page reaches behind the status bar and the home indicator. Without this, iOS keeps
// everything `fixed` out of there, so a dialog's backdrop leaves the page showing above it.
// Whatever touches an edge of the screen has to stay clear of `env(safe-area-inset-*)` itself.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const hasClerkKeys =
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes("placeholder");

  const content = (
    <html
      lang="en"
      className={`${voyanui.variable} bg-gradient-to-br from-slate-50 via-sky-50 to-slate-100 bg-fixed`}
    >
      <body className="antialiased bg-transparent text-slate-900 flex flex-col font-sans relative isolate">
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-10 bg-gradient-to-br from-slate-50 via-sky-50 to-slate-100 pointer-events-none"
        />
        <main className="flex-1 max-w-5xl mx-auto w-full space-y-8 pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] pt-[calc(2.5rem+env(safe-area-inset-top))] pb-[calc(6.5rem+max(1.5rem,env(safe-area-inset-bottom)))]">
          <PlayerEyeSettings>{children}</PlayerEyeSettings>
        </main>

        <div className="fixed inset-x-0 bottom-0 z-nav backdrop-blur">
          <div className="w-full pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div className="max-w-5xl mx-auto">
              <Suspense fallback={null}>
                <BottomNav />
              </Suspense>
            </div>
          </div>
        </div>
        <AppAudio />
        <Analytics />
      </body>
    </html>
  );

  return hasClerkKeys ? <ClerkProvider>{content}</ClerkProvider> : content;
}
