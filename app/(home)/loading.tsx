import {
  VILLAGE,
  VILLAGES,
  VILLAGE_HEADS,
  VILLAGE_LINE,
  VILLAGE_NAME,
  YOU_BOX,
  YOU_HEAD,
} from "../lib/companyLayout";

function ShimmerBox({ className }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-slate-200 ${className || ""}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 motion-reduce:animate-none" />
    </div>
  );
}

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
                <ShimmerBox className="mx-auto h-5 w-16 rounded" />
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
