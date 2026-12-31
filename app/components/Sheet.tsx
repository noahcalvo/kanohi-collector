"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useScrollLock } from "../hooks/useScrollLock";

/**
 * A small dialog over the page or over another dialog. Escape and a press outside close
 * it, and the page behind it can't scroll. Mount it to open it; whoever does gives focus
 * back when it's gone.
 */
export function Sheet({
  label,
  placement = "center",
  onClose,
  children,
}: {
  label: string;
  /** On a phone, `bottom` puts it within reach of a thumb. On a wider screen it's centered. */
  placement?: "center" | "bottom";
  onClose: () => void;
  children: ReactNode;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  useFocusTrap(sheetRef, true);
  useScrollLock(true);

  useEffect(() => {
    sheetRef.current?.focus({ preventScroll: true });
  }, []);

  // Stopped here, Escape never reaches the listener a dialog below has on window.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const bottom = placement === "bottom";
  // In the body, as a card that moves or scrolls would hold a fixed box inside itself.
  const portal = createPortal(
    <>
      {/* Apart from the color: a Safari tab paints it behind the clock too, but not if it has a blur. */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-dialog animate-reveal-fade backdrop-blur-sm [animation-duration:200ms]"
      />
      <div
        className="fixed inset-0 z-dialog animate-reveal-fade overflow-y-auto overscroll-contain bg-slate-200/70 [animation-duration:200ms]"
      >
        <div
          className={`flex min-h-full justify-center ${
            bottom ? "items-end px-2.5 sm:items-center sm:px-4" : "items-center px-4"
          } pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]`}
          onMouseDown={(event) => {
            if (event.target !== event.currentTarget) return;
            // The press's own focus move would run after focus is returned.
            event.preventDefault();
            onClose();
          }}
        >
          <div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className={`w-full max-w-md rounded-3xl p-5 text-slate-900 shadow-float focus:outline-none ${
              bottom ? "bg-gradient-to-b from-sky-50 to-white to-60%" : "bg-white"
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
  // react-dom's types come with their own copy of React's.
  return portal as ReactElement;
}

/** The round button in the corner of a sheet. Put it in a `relative` box around the content. */
export function SheetClose({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      aria-label="Close"
      onClick={onClose}
      className="press absolute -right-1 -top-1 z-10 flex size-11 items-center justify-center rounded-full bg-white shadow-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
    >
      <X aria-hidden="true" size={18} />
    </button>
  );
}
