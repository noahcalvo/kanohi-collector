"use client";

import { colorToHex } from "../../lib/colors";
import { colorLabel } from "../../lib/labels";

/** A row of swatches, one for each color a mask can have. */
export function ColorPicker({
  maskId,
  colors,
  currentColor,
  onSelectColor,
  busy,
}: {
  maskId: string;
  colors: string[];
  currentColor: string;
  onSelectColor: (maskId: string, color: string) => void;
  busy: boolean;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          onPointerDown={(e) => {
            // Prevent focus (which can trigger group-focus-within popovers),
            // but allow the event to bubble so ArtCard can suppress hover popovers.
            if (e.pointerType !== "touch") e.preventDefault();
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (!busy) onSelectColor(maskId, color);
          }}
          // Not disabled: that drops the focus of the swatch just picked.
          aria-disabled={busy || undefined}
          className="group/swatch flex h-10 w-10 items-center justify-center rounded-full aria-disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
          title={colorLabel(color)}
          aria-label={colorLabel(color)}
          aria-pressed={currentColor === color}
        >
          <span
            className={`h-7 w-7 rounded-full border transition ease-out group-hover/swatch:scale-105 ${
              currentColor === color
                ? "border-white ring-2 ring-slate-500 shadow-soft"
                : "border-slate-300"
            }`}
            style={{ backgroundColor: colorToHex(color) }}
          />
        </button>
      ))}
    </div>
  );
}
