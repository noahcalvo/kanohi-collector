function ShimmerBox({ className }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-slate-200 ${className || ""}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 motion-reduce:animate-none" />
    </div>
  );
}

// A collapsed expandable section: its title and chevron.
function DrawerRow() {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <ShimmerBox className="h-7 w-40 rounded" />
      <ShimmerBox className="h-5 w-5 rounded-full" />
    </div>
  );
}

export default function CollectionLoading() {
  return (
    <div className="space-y-6">
      {/* Generations */}
      <section className="card">
        <div className="mt-3 space-y-4">
          <DrawerRow />
          <DrawerRow />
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

      {/* Full Collection */}
      <section className="card">
        <DrawerRow />
      </section>
    </div>
  );
}
