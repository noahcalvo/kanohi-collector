import Image from "next/image";
import { PACK_HEADROOM } from "../lib/packLayout";

/** With more packs than this behind the first, only the count goes up. */
const MOST_BEHIND = 4;
/** One pixel of the drawing, which is 32 by 24. */
const STEP_X = 100 / 32;
const STEP_Y = 100 / 24;

const art = (
  <Image
    src="/pack/pack.png"
    alt=""
    width={256}
    height={192}
    className="h-auto w-full [image-rendering:pixelated]"
    draggable={false}
    // Small, and every pixel of it shows.
    unoptimized
    priority
  />
);

/** The packs that are ready, one behind the other, with their number on the first. A picture only. */
export function PackStack({ stored }: { stored: number }) {
  const behind = Math.min(Math.max(stored - 1, 0), MOST_BEHIND);

  return (
    <div
      aria-hidden="true"
      className={`relative ${PACK_HEADROOM}`}
      // The stack as a whole stays in the middle.
      style={{ transform: `translateX(${(-behind * STEP_X) / 2}%)` }}
    >
      {/* The one furthest back first, and paler the further back. */}
      {Array.from({ length: behind }, (_, index) => behind - index).map((depth) => (
        <div
          key={depth}
          data-part="behind"
          className="absolute inset-0 bg-slate-100 shadow-soft"
          style={{ transform: `translate(${depth * STEP_X}%, ${-depth * STEP_Y}%)` }}
        >
          <div style={{ opacity: 0.8 - depth * 0.13 }}>{art}</div>
        </div>
      ))}
      <div className="relative drop-shadow-art">
        <div className="group-focus-visible:ring-4 group-focus-visible:ring-sky-300">{art}</div>
      </div>
      {stored > 1 && (
        <span
          data-part="count"
          className="absolute -bottom-3 -right-3 rounded-full bg-white/95 px-4 py-1.5 text-lg font-semibold tabular-nums text-slate-900 shadow-float md:-bottom-4 md:-right-4 md:px-5 md:py-2 md:text-2xl"
        >
          ×{stored}
        </span>
      )}
    </div>
  );
}
