import type { CollectionMask } from "../../lib/types";
import { ColoredMask } from "./ColoredMask";

/** A small mask to pick from a row, with a line under it. */
export function MaskThumb({
  mask,
  color,
  label,
  caption,
  picked,
  busy = false,
  onPick,
}: {
  mask: CollectionMask;
  color: string;
  label: string;
  caption: string;
  picked: boolean;
  busy?: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={picked}
      // Not disabled: that drops the focus of the one just picked.
      aria-disabled={busy || undefined}
      onClick={() => {
        if (!busy) onPick();
      }}
      className="w-[4.75rem] shrink-0 rounded-2xl text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 aria-disabled:cursor-default"
    >
      <span
        className={`block rounded-2xl border-2 p-1.5 transition-colors ease-out ${
          picked ? "border-sky-300 bg-sky-50" : "border-transparent bg-slate-50 hover:bg-sky-50"
        }`}
      >
        <ColoredMask
          maskId={mask.mask_id}
          color={color}
          transparent={mask.transparent}
          alt=""
          className="aspect-square w-full"
        />
      </span>
      <span className="mt-0.5 block text-xs text-slate-600">{caption}</span>
    </button>
  );
}
