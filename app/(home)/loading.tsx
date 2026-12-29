import { ShimmerBox } from "../components/ShimmerBox";
import {
  VILLAGE,
  VILLAGES,
  VILLAGE_ELEMENT,
  VILLAGE_HEADS,
  VILLAGE_LINE,
  VILLAGE_NAME,
  YOU_BOX,
  YOU_HEAD,
} from "../lib/companyLayout";

export default function HomeLoading() {
  return (
    <div className="space-y-6">
      {/* Pack area: the same boxes as the loaded one, so nothing jumps. */}
      <section className="flex flex-col items-center py-2">
        <ShimmerBox className="h-[9.75rem] w-52 rounded-2xl" />
        <ShimmerBox className="mt-4 h-7 w-36 rounded" />
        <ShimmerBox className="mt-4 h-12 w-40 rounded-full" />
        <ShimmerBox className="mt-3 h-5 w-44 rounded" />
      </section>

      {/* The company, which takes the same room whoever has joined. */}
      <section>
        <div className={YOU_BOX}>
          <ShimmerBox className={`${YOU_HEAD} rounded-3xl`} />
          <ShimmerBox className="mt-2 h-6 w-12 rounded" />
          <ShimmerBox className="h-5 w-40 rounded" />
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
