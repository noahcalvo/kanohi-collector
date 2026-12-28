function ShimmerBox({ className }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-slate-200 ${className || ""}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 motion-reduce:animate-none" />
    </div>
  );
}

function SlotSkeleton() {
  return (
    <div className="flex flex-col items-center rounded-3xl bg-white/60 p-5 shadow-soft">
      <ShimmerBox className="h-4 w-24 self-start rounded" />
      <ShimmerBox className="mt-4 h-28 w-28 rounded-full md:h-32 md:w-32" />
      <ShimmerBox className="mt-3 h-7 w-full rounded" />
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

      {/* Equipped */}
      <section className="card">
        <ShimmerBox className="h-7 w-32 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
          <SlotSkeleton />
          <SlotSkeleton />
        </div>
      </section>
    </div>
  );
}
