import {
  VILLAGE,
  VILLAGES,
  VILLAGE_ELEMENT,
  VILLAGE_HEADS,
  VILLAGE_LINE,
  VILLAGE_NAME,
  YOUR_POWERS,
  YOU_BOX,
  YOU_HEAD,
} from "../lib/companyLayout";
import { PACK_BOX, PACK_HEADROOM } from "../lib/packLayout";
import { ShimmerBox } from "./ShimmerBox";

/** Home without its title, before its data is there. */
export function HomePlaceholder() {
  return (
    <div className="space-y-6">
      {/* Pack area: the same boxes as the loaded one, so nothing jumps. */}
      <section className="flex flex-col items-center py-2">
        <div className={PACK_BOX}>
          <ShimmerBox className={`${PACK_HEADROOM} aspect-[4/3] rounded-2xl`} />
        </div>
        <ShimmerBox className="mt-6 h-5 w-44 rounded" />
      </section>

      {/* The company, which takes the same room whoever has joined. */}
      <section>
        <div className={YOU_BOX}>
          <ShimmerBox className={`${YOU_HEAD} rounded-full`} />
          <ShimmerBox className="h-6 w-12 rounded" />
          <ShimmerBox className="mt-1 h-5 w-40 rounded" />
          <ShimmerBox className="mt-3 h-9 w-36 rounded-full" />
          <ShimmerBox className={`${YOUR_POWERS} h-9 w-32 rounded-full`} />
        </div>
        <div className={VILLAGES}>
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className={`${VILLAGE} bg-white/40`}>
              <div className={VILLAGE_NAME}>
                <ShimmerBox className="h-5 w-20 rounded" />
              </div>
              <div className={VILLAGE_ELEMENT}>
                <ShimmerBox className="mx-auto h-4 w-10 rounded" />
              </div>
              <div className={VILLAGE_HEADS}>
                <ShimmerBox className="aspect-square rounded-2xl" />
                <ShimmerBox className="aspect-square rounded-2xl" />
              </div>
              <div className={VILLAGE_LINE}>
                <ShimmerBox className="mx-auto h-4 w-24 rounded" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
