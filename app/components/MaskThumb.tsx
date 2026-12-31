import { Check } from "lucide-react";
import { colorToHex } from "../../lib/colors";
import type { CollectionMask } from "../../lib/types";
import { ColoredMask } from "./ColoredMask";
import { FavoriteHeart } from "./FavoriteHeart";
import { OLD_MASK_LOOK } from "./HeroImage";

/** Too close to the page's own color to be seen without an edge. */
const PALE = ["white", "light gray"];

const DOTS = {
  sm: { row: "mt-1 justify-center gap-[3px]", dot: "size-1.5" },
  md: { row: "flex-wrap gap-1", dot: "size-2.5" },
};

/**
 * Only for looking: a tap on one picks what it's under. Eight small ones fit in a line under a
 * mask, the most it can have. The same color can be there twice.
 */
export function ColorDots({ colors, size = "sm" }: { colors: string[]; size?: keyof typeof DOTS }) {
  const { row, dot } = DOTS[size];
  return (
    <span aria-hidden="true" className={`flex ${row}`}>
      {colors.map((color, i) => (
        <span
          key={i}
          className={`${dot} rounded-full ${PALE.includes(color) ? "ring-1 ring-inset ring-slate-400" : ""}`}
          style={{ backgroundColor: colorToHex(color) }}
        />
      ))}
    </span>
  );
}

/** A small mask to pick from a row, with a line under it unless it's `compact`. */
export function MaskThumb({
  mask,
  color,
  label,
  caption,
  colors = [],
  picked,
  compact = false,
  worn = false,
  old = false,
  favorite = false,
  busy = false,
  onPick,
}: {
  mask: Pick<CollectionMask, "mask_id" | "transparent">;
  color: string;
  label: string;
  caption: string;
  /** A dot for each, under the caption. Say them in `label` too. */
  colors?: string[];
  picked: boolean;
  compact?: boolean;
  /** The one that's on now, which can be another than the one picked. */
  worn?: boolean;
  /** Your old mask, which has been through a lot. */
  old?: boolean;
  /** Puts a heart on it. Say it in `label` too. */
  favorite?: boolean;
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
      className={`press relative ${compact ? "w-12" : "w-[4.75rem]"} shrink-0 rounded-2xl text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 aria-disabled:cursor-default`}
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
      {favorite && (
        <FavoriteHeart className="pointer-events-none absolute left-0.5 top-0.5 w-5 drop-shadow-sm" />
      )}
      {worn && (
        <Check
          aria-hidden="true"
          strokeWidth={3}
          className="absolute bottom-0 right-0 size-4 rounded-full bg-sky-700 p-0.5 text-white"
        />
      )}
      {!compact && <span className="mt-0.5 block text-xs text-slate-600">{caption}</span>}
      {colors.length > 0 && <ColorDots colors={colors} />}
    </button>
  );
}
