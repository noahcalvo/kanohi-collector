/** Something is in there. It's the same mist however much is, and never shows a shape. */
export function Mist({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-3xl ${className}`}>
      <div aria-hidden="true" className="absolute inset-0 blur-[9px]">
        {/* Banks of it, back to front. */}
        <div className="absolute left-[4%] top-[16%] h-1/2 w-3/5 rounded-[50%] bg-slate-300/70" />
        <div className="absolute left-[42%] top-[24%] h-3/5 w-[54%] rounded-[50%] bg-slate-300/60" />
        <div className="absolute left-[12%] top-[48%] h-[42%] w-[78%] rounded-[50%] bg-slate-100" />
        <div className="absolute left-[36%] top-[20%] h-1/4 w-[30%] rounded-[50%] bg-white/90" />
      </div>
      <p className="relative px-3 text-center text-xs text-slate-600">{label}</p>
    </div>
  );
}
