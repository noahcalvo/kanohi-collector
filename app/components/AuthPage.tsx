import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClasses } from "./Button";

/** Clerk's card with a way back above it, as an app on an iPhone's home screen has no back button. */
export function AuthPage({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-4">
      {/* A visitor is taken on to /splash. Not prefetched, for the reason in BottomNav. */}
      <Link
        href="/"
        prefetch={false}
        className={buttonClasses({ variant: "quiet", className: "-ml-4 min-h-11 gap-1" })}
      >
        <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        Back
      </Link>
      {/* A field that gets the focus stops above the bottom nav, not under it. */}
      <div className="flex w-full justify-center [&_*]:scroll-mb-32">{children}</div>
    </div>
  );
}
