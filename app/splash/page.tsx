import Link from "next/link";
import { buttonClasses } from "../components/Button";
import { PageHeader } from "../components/PageHeader";
import { SplashMask } from "./SplashMask";

export default function SplashPage() {
  return (
    // There is no bottom nav here, so take back the room the layout keeps for it. What's left is
    // the layout's 2.5rem above this and 0.5rem below, next to the edges of the screen.
    <div className="-mb-24 flex min-h-[calc(100dvh-3rem-env(safe-area-inset-top)-max(1.5rem,env(safe-area-inset-bottom)))] flex-col items-center justify-center text-center">
      <SplashMask />

      <div className="mt-8">
        <PageHeader title="Every mask has a story.">
          <p className="mx-auto mt-4 max-w-xs leading-relaxed text-slate-600">
            Open packs, discover Kanohi, and build an album that&apos;s yours.
          </p>
        </PageHeader>
      </div>

      <div className="mt-10 flex w-full max-w-xs flex-col items-center gap-2">
        <Link href="/tutorial" className={buttonClasses({ size: "lg", className: "w-full" })}>
          Start collecting
        </Link>
        <Link href="/sign-in" className={buttonClasses({ variant: "quiet" })}>
          Sign in
        </Link>
      </div>

      <p className="mt-4 text-xs text-slate-500">No account needed. You can play as a guest.</p>
    </div>
  );
}
