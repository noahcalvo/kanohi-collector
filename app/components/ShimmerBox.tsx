/** Holds the place of something that is still loading. */
export function ShimmerBox({ className }: { className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-slate-200 ${className || ""}`}>
      <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 motion-reduce:animate-none" />
    </div>
  );
}
