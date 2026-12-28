import Image from "next/image";
import { OPENING_LINE } from "../../lib/revealCopy";
import { PACK_LIFT_MS } from "../lib/packTiming";

/** The pack: shakes twice, again if it has to wait, then its top lifts away and it fades. */
export function OpeningPack({
  lifting,
  onShaken,
}: {
  lifting: boolean;
  /** Called after every two shakes, when the pack is upright again. */
  onShaken?: () => void;
}) {
  const liftTime = { animationDuration: `${PACK_LIFT_MS}ms` };

  return (
    <div
      className={
        "flex flex-col items-center " + (lifting ? "animate-pack-fade" : "animate-reveal-fade")
      }
      style={lifting ? liftTime : undefined}
    >
      {/* The animation keeps the time, as it can start late: the dialog loads when first used.
          Reduced motion gets one that only does that. */}
      <div
        className={lifting ? undefined : "animate-pack-rock motion-reduce:animate-pack-still"}
        onAnimationIteration={onShaken}
      >
        {/* The two halves together are the closed pack. */}
        <div className="relative w-52 drop-shadow-art">
          <Image
            src="/pack/pack-bottom.png"
            alt=""
            width={256}
            height={192}
            priority
            className="h-auto w-full"
          />
          <Image
            src="/pack/pack-top.png"
            alt=""
            width={256}
            height={40}
            priority
            className={
              "absolute inset-x-0 top-0 h-auto w-full" +
              (lifting ? " animate-pack-lift motion-reduce:animate-none" : "")
            }
            style={lifting ? liftTime : undefined}
          />
        </div>
      </div>
      <p className="mt-6 text-slate-600">{OPENING_LINE}</p>
    </div>
  );
}
