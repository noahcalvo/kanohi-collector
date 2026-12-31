"use client";

import { BookOpen, Home, Package, Settings as SettingsIcon, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type MouseEvent } from "react";
import { forgetHeld } from "../lib/heldData";
import { isPlainClick } from "../lib/plainClick";
import { buttonClasses } from "./Button";

const items = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/collection", label: "Collection", Icon: Package },
  { href: "/chronicle", label: "Chronicle", Icon: BookOpen },
  { href: "/friends", label: "Friends", Icon: Users },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [tapped, setTapped] = useState(pathname);
  const [leaving, startLeaving] = useTransition();

  const hideNav = pathname === "/splash" || pathname.startsWith("/tutorial");

  // For a visitor every link leads to /splash. Prefetched here, Home would still do so after the tutorial.
  const signingIn = pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up");

  // Whoever plays after this may be someone else.
  const mayChangePlayer = hideNav || signingIn;
  useEffect(() => {
    if (mayChangePlayer) forgetHeld();
  }, [mayChangePlayer]);

  if (hideNav) return null;

  // The path only changes once the next page has something to show, which can take a slow server
  // a second. The button answers the tap at once, and goes back by itself if nothing comes of it.
  const lit = leaving ? tapped : pathname;

  const linkProps = (href: string) => ({
    href,
    // A page prefetched from itself comes with its data, not just placeholders.
    prefetch: pathname === href || signingIn ? false : undefined,
    onClick: (event: MouseEvent) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      setTapped(href);
      startLeaving(() => router.push(href));
    },
    "aria-current": pathname === href ? ("page" as const) : undefined,
    className: buttonClasses({
      variant: lit === href ? "primary" : "secondary",
      // Five of them fit next to each other on the narrowest phone.
      className: "w-full !px-1",
    }),
  });

  return (
    <nav
      className="opaque-card p-2 flex items-center gap-2 bg-white/100"
      aria-label="Primary"
    >
      {items.map(({ href, label, Icon }) => (
        <div key={href} className="relative min-w-0 flex-1">
          <Link {...linkProps(href)} aria-label={label}>
            <Icon aria-hidden="true" className="block md:hidden w-5 h-5" />
            <span className="hidden md:block">{label}</span>
          </Link>
        </div>
      ))}
      {/* Wrapped like the other items, so the padding doesn't widen this one. */}
      <div className="relative min-w-0 flex-1">
        <Link {...linkProps("/settings")} aria-label="Settings">
          <SettingsIcon aria-hidden="true" className="w-5 h-5" />
        </Link>
      </div>
    </nav>
  );
}
