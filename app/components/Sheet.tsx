"use client";

import { useEffect, useRef, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useFocusTrap } from "../hooks/useFocusTrap";

/**
 * A small dialog over the page or over another dialog. Escape and a press outside close
 * it. Mount it to open it; whoever does gives focus back when it's gone.
 */
export function Sheet({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);
  useFocusTrap(sheetRef, true);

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

  // In the body, as a card that moves or scrolls would hold a fixed box inside itself.
  const portal = createPortal(
    <div
      data-popover-suppress="true"
      className="fixed inset-0 z-dialog animate-reveal-fade overflow-y-auto overscroll-contain bg-slate-200/70 backdrop-blur-sm [animation-duration:200ms]"
    >
      <div
        className="flex min-h-full items-center justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]"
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
          className="w-full max-w-md rounded-3xl bg-white p-5 text-slate-900 shadow-float focus:outline-none"
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
  // react-dom's types come with their own copy of React's.
  return portal as ReactElement;
}
