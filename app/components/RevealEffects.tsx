import type { CSSProperties } from "react";
import { burstPixels, revealColors, type RevealEffectSet } from "../../lib/revealEffects";

const CENTERED = "absolute left-1/2 top-1/2";
// Under the mask and the words, over the page.
const LAYER = "pointer-events-none absolute inset-0 -z-10";

/**
 * Behind a mask as it is revealed: its color blooms across the page, and pixels and
 * rays come with the better ones. Its parent must be `relative` and the page must clip
 * it, as it reaches far past the mask.
 */
export function RevealEffects({
  color,
  effects,
  delayMs,
  leaving,
}: {
  color: string;
  effects: RevealEffectSet;
  /** How long to wait for the mask's color. */
  delayMs: number;
  /** The mask is on its way out, and its light goes with it. */
  leaving: boolean;
}) {
  const colors = revealColors(color);
  const { bloom } = colors;

  return (
    <div
      aria-hidden="true"
      className={`${LAYER} transition-opacity duration-300 ${leaving ? "opacity-0" : ""}`}
      style={{ "--reveal-delay": `${delayMs}ms` } as CSSProperties}
    >
      {effects.bloom && (
        <div
          // Small and scaled up, so that the browser needn't draw a layer larger than the page.
          className={`${CENTERED} -ml-[20vmax] -mt-[20vmax] h-[40vmax] w-[40vmax] scale-[4] animate-bloom rounded-full will-change-transform motion-reduce:animate-bloom-fade ${
            effects.bloom === "faint"
              ? "opacity-20 [--bloom-peak:0.35]"
              : "opacity-45 [--bloom-peak:0.8]"
          }`}
          style={{
            background: `radial-gradient(closest-side, ${bloom}99, ${bloom}40 45%, ${bloom}00)`,
          }}
        />
      )}

      {effects.rays && (
        <div
          className={`${CENTERED} -ml-96 -mt-96 h-[48rem] w-[48rem] animate-rays opacity-60 will-change-transform [mask-image:radial-gradient(closest-side,black_20%,transparent)] motion-reduce:hidden`}
          style={{
            background: `repeating-conic-gradient(${bloom} 0 9deg, transparent 9deg 30deg)`,
          }}
        />
      )}

      {effects.pixels > 0 && (
        <div className="motion-reduce:hidden">
          <Burst count={effects.pixels} colors={colors.pixels} delayMs={delayMs} />
        </div>
      )}
    </div>
  );
}

/** Pixels that fly out from the middle of their parent, once, in these four colors. */
export function Burst({
  count,
  colors,
  delayMs,
}: {
  count: number;
  colors: string[];
  delayMs: number;
}) {
  return burstPixels(count).map(({ x, y, size, durationMs }, i) => (
    <span
      key={i}
      className={`${CENTERED} animate-burst`}
      style={
        {
          width: size,
          height: size,
          // Sizes also go by fours, so shift to give each size every color.
          background: colors[(i + Math.floor(i / 4)) % 4],
          animationDuration: `${durationMs}ms`,
          "--reveal-delay": `${delayMs}ms`,
          "--x": `${x}px`,
          "--y": `${y}px`,
        } as CSSProperties
      }
    />
  ));
}
