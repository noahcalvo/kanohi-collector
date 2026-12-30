"use client";

import { BookOpen, Home, Package, Settings as SettingsIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonClasses } from "./Button";

const items = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/collection", label: "Collection", Icon: Package },
  { href: "/chronicle", label: "Chronicle", Icon: BookOpen },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  const hideNav = pathname === "/splash" || pathname.startsWith("/tutorial");

  if (hideNav) return null;

  // For a visitor every link leads to /splash. Prefetched here, Home would still do so after the tutorial.
  const signingIn = pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up");

  return (
    <nav
      className="opaque-card p-2 flex items-center gap-2 bg-white/100"
      aria-label="Primary"
    >
      {items.map((item) => {
        const active = pathname === item.href;
        const Icon = item.Icon;

        return (
          <div key={item.href} className="relative flex-1">
            <Link
              href={item.href}
              // A page prefetched from itself comes with its data, not just placeholders.
              prefetch={active || signingIn ? false : undefined}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={buttonClasses({
                variant: active ? "primary" : "secondary",
                className: "w-full",
              })}
            >
              <Icon aria-hidden="true" className="block md:hidden w-5 h-5" />
              <span className="hidden md:block">{item.label}</span>
            </Link>
          </div>
        );
      })}
      {/* Wrapped like the other items, so the padding doesn't widen this one. */}
      <div className="relative flex-1">
        <Link
          href="/settings"
          prefetch={pathname === "/settings" || signingIn ? false : undefined}
          aria-label="Settings"
          aria-current={pathname === "/settings" ? "page" : undefined}
          className={buttonClasses({
            variant: pathname === "/settings" ? "primary" : "secondary",
            className: "w-full",
          })}
        >
          <SettingsIcon aria-hidden="true" className="w-5 h-5" />
        </Link>
      </div>
    </nav>
  );
}
