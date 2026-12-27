function ShimmerBox({ className }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-slate-200 ${className || ""}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 motion-reduce:animate-none" />
    </div>
  );
}

// An expandable section's title and chevron.
function DrawerRow() {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <ShimmerBox className="h-7 w-40 rounded" />
      <ShimmerBox className="h-5 w-5 rounded-full" />
    </div>
  );
}

// The same boxes as a CollectionMaskCard, so nothing jumps.
function CardSkeleton() {
  return (
    <div className="w-[220px] flex-none rounded-3xl bg-white/60 p-5 shadow-soft md:w-auto">
      <ShimmerBox className="mx-auto mb-2 mt-6 h-28 w-28 rounded-full md:h-32 md:w-32" />
      <ShimmerBox className="mx-auto h-6 w-24 rounded" />
      <ShimmerBox className="mx-3 mt-3 h-[30px] rounded" />
      <div className="mt-2 flex h-10 items-center justify-center">
        <ShimmerBox className="h-7 w-28 rounded-full" />
      </div>
      <ShimmerBox className="mt-3 h-9 rounded-full" />
    </div>
  );
}

function RaritySkeleton({ cards }: { cards: number }) {
  return (
    <div>
      <ShimmerBox className="mb-3 h-5 w-24 rounded" />
      {cards === 0 ? (
        <ShimmerBox className="h-5 w-36 rounded" />
      ) : (
        <div className="-mx-4 flex gap-4 overflow-hidden px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
          {Array.from({ length: cards }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CollectionLoading() {
  return (
    <div className="space-y-6">
      {/* One generation, open, holding what a new player has: no Mythics yet. */}
      <section className="card">
        <div className="mt-3">
          <DrawerRow />
          <div className="space-y-6 p-4">
            <RaritySkeleton cards={0} />
            <RaritySkeleton cards={1} />
            <RaritySkeleton cards={2} />
          </div>
        </div>
      </section>

      {/* Album */}
      <section className="card">
        <div className="flex flex-col items-center gap-2">
          <ShimmerBox className="h-7 w-24 rounded" />
          <ShimmerBox className="h-5 w-40 rounded" />
        </div>
        <div className="mt-10 flex justify-center">
          <ShimmerBox className="h-6 w-28 rounded-full" />
        </div>
        <div className="mt-6 grid grid-cols-3 gap-x-3 gap-y-8 md:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <ShimmerBox className="aspect-square w-full max-w-[5rem] rounded-full" />
              <ShimmerBox className="h-4 w-14 rounded" />
            </div>
          ))}
        </div>
      </section>

      {/* Full collection */}
      <section className="card">
        <DrawerRow />
      </section>
    </div>
  );
}
