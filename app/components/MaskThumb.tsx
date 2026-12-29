import { Check } from "lucide-react";
import type { CollectionMask } from "../../lib/types";
import { ColoredMask } from "./ColoredMask";
import { OLD_MASK_LOOK } from "./HeroImage";

/** A small mask to pick from a row, with a line under it unless it's `compact`. */
export function MaskThumb({
  mask,
  color,
  label,
  caption,
  picked,
  compact = false,
  worn = false,
  old = false,
  busy = false,
  onPick,
}: {
  mask: Pick<CollectionMask, "mask_id" | "transparent">;
  color: string;
  label: string;
  caption: string;
  picked: boolean;
  compact?: boolean;
  /** The one that's on now, which can be another than the one picked. */
  worn?: boolean;
  /** Your old mask, which has been through a lot. */
  old?: boolean;
  busy?: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={picked}
      aria-current={worn ? "true" : undefined}
      // Not disabled: that drops the focus of the one just picked.
      aria-disabled={busy || undefined}
      onClick={() => {
        if (!busy) onPick();
      }}
      className={`${compact ? "relative w-12" : "w-[4.75rem]"} shrink-0 rounded-2xl text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 aria-disabled:cursor-default`}
    >
      <span
        className={`block rounded-2xl border-2 transition-colors ease-out ${compact ? "p-1" : "p-1.5"} ${
          picked ? "border-sky-300" : "border-transparent hover:border-slate-200"
        }`}
      >
        <ColoredMask
          maskId={mask.mask_id}
          color={color}
          transparent={mask.transparent}
          alt=""
          className={`aspect-square w-full ${old ? OLD_MASK_LOOK : ""}`}
        />
      </span>
      {worn && (
        <Check
          aria-hidden="true"
          strokeWidth={3}
          className="absolute bottom-0 right-0 size-4 rounded-full bg-sky-700 p-0.5 text-white"
        />
      )}
      {!compact && <span className="mt-0.5 block text-xs text-slate-600">{caption}</span>}
    </button>
  );
}
