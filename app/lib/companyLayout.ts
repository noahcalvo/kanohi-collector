// Home's company and its loading placeholder use the same boxes, so nothing jumps.

export const YOU_BOX = "mx-auto flex max-w-xs flex-col items-center pt-3 text-center";
/** The size of `<Reflection>` on Home. */
export const YOU_HEAD = "h-[11.68rem] w-[14.8rem] max-w-full";
/** The button under the portrait. */
export const YOUR_POWERS = "mt-2";
export const VILLAGES = "mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4";
export const VILLAGE = "rounded-2xl border border-slate-200/60 p-3 text-center shadow-soft md:p-5";
export const VILLAGE_NAME =
  "flex items-center justify-center gap-1.5 text-sm font-semibold leading-5";
export const VILLAGE_ELEMENT = "text-xs text-slate-500";
export const VILLAGE_HEADS = "mx-auto mt-2 md:mt-4 grid max-w-[15rem] grid-cols-2 gap-1";
/**
 * The same row once a companion stands in it, see `<VillageRow>`. It takes the same height, but
 * runs out to the edges of the box, so `--side` is what's left on each side of the two heads.
 */
export const VILLAGE_ROW =
  "relative mt-2 md:mt-4 -mx-3 md:-mx-5 flex [--side:max(0.75rem,50%-7.5rem)] md:[--side:max(1.25rem,50%-7.5rem)]";
/**
 * Whatever scrolls also cuts off what sticks out of it. The padding leaves room for a Huna's
 * tip and the shadows, and the margins take it back. A head fades as it goes in or out of the
 * row, by how far along it is (`--along`), so nothing is ever seen cut in half. While it's
 * out, its edge can't be pressed.
 */
export const VILLAGE_ROW_HEADS =
  "-mt-4 -mb-10 flex w-full snap-x snap-mandatory gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain scroll-smooth px-[var(--side)] pt-4 pb-10 scroll-px-[var(--side)] motion-reduce:scroll-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:w-[calc(50%-2px)] [&>*]:shrink-0 [&>:first-child]:snap-start [&>:last-child]:snap-end [&>:first-child]:opacity-[calc(1-var(--along,0))] [&>:last-child]:opacity-[var(--along,0)] [&>*]:[transition-property:transform] data-[at=start]:[&>:last-child]:pointer-events-none data-[at=end]:[&>:first-child]:pointer-events-none";
/** Beside the heads. On a phone that's narrow, so it takes presses a little outside the box too. */
export const VILLAGE_ROW_ARROW =
  "absolute inset-y-0 w-[var(--side)] items-center justify-center text-slate-500 transition-opacity duration-300 before:absolute before:inset-y-0 before:w-1.5 focus:outline-none";
/**
 * Two lines on a phone, where the longest one doesn't fit on one. The tip of a Huna reaches
 * below a head's square, so there's room for it above the names.
 */
export const VILLAGE_LINE = "mt-1.5 md:mt-3 min-h-8 text-xs text-balance sm:min-h-4";
