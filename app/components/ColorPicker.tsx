"use client";

import { colorToHex } from "../../lib/colors";
import { colorLabel } from "../../lib/labels";

/** A row of swatches, one for each available color. */
export function ColorPicker<Color extends string>({
  swatch = colorToHex,
  colors,
  currentColor,
  onSelectColor,
  busy,
}: {
  swatch?: (color: Color) => string;
  colors: readonly Color[];
  currentColor: Color;
  onSelectColor: (color: Color) => void;
  busy?: boolean;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          onClick={() => {
            if (!busy) onSelectColor(color);
          }}
          // Not disabled: that drops the focus of the swatch just picked.
          aria-disabled={busy || undefined}
          className="press group/swatch flex h-10 w-10 items-center justify-center rounded-full aria-disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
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
            style={{ backgroundColor: swatch(color) }}
          />
        </button>
      ))}
    </div>
  );
}
