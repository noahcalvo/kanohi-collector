"use client";

import type { ReactNode, RefObject } from "react";
import { useFocusTrap } from "../hooks/useFocusTrap";

const ALIGN = {
  center: "justify-center pt-[max(1.5rem,env(safe-area-inset-top))]",
  // What's first stays where it is, however much comes under it.
  top: "justify-start pt-[max(8dvh,env(safe-area-inset-top))]",
};

/** The whole pale page a scene plays on. It holds the focus, and whoever fills it says where that starts. */
export function SceneFrame({
  label,
  dialogRef,
  describedBy,
  onClick,
  align = "center",
  fadeIn = false,
  children,
}: {
  /** What a screen reader calls it. */
  label: string;
  dialogRef: RefObject<HTMLDivElement>;
  /** The id of what a screen reader reads out as it opens. */
  describedBy?: string;
  onClick?: () => void;
  align?: keyof typeof ALIGN;
  fadeIn?: boolean;
  children: ReactNode;
}) {
  useFocusTrap(dialogRef, true);
  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      aria-describedby={describedBy}
      tabIndex={-1}
      onClick={onClick}
      className={`fixed inset-0 z-dialog h-[100dvh] overflow-y-auto overflow-x-hidden overscroll-contain bg-gradient-to-b from-[#e7f2fa] via-[#d8e7f1] to-[#eef5f9] text-slate-900 focus:outline-none ${fadeIn ? "animate-reveal-fade" : ""}`}
    >
      <div
        className={`relative flex min-h-full flex-col items-center overflow-clip px-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center ${ALIGN[align]}`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_34%,#fff,rgb(255_255_255/0))]"
        />
        {children}
      </div>
    </div>
  );
}
