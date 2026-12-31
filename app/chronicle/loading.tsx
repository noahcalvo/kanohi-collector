import { WhileLoading } from "../components/createScreen";
import { ShimmerBox } from "../components/ShimmerBox";

// The same boxes as the page, so little jumps.
export default function ChronicleLoading() {
  return (
    <WhileLoading>
      <ShimmerBox className="mt-2 h-6 w-72 max-w-full rounded" />

      <ShimmerBox className="mt-8 h-5 w-32 rounded" />
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        {[0, 1, 2].map((goal) => (
          <div
            key={goal}
            className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/50 px-4 py-3"
          >
            <ShimmerBox className="h-12 w-12 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <ShimmerBox className="h-4 w-28 rounded" />
              <ShimmerBox className="h-4 w-20 rounded" />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 md:grid md:grid-cols-[10rem_minmax(0,1fr)] md:gap-x-6">
        <div className="pl-6 md:pl-0 md:pt-6">
          <ShimmerBox className="h-5 w-32 rounded md:ml-auto" />
        </div>
        <div className="ml-1 border-l-2 border-sky-100 pl-5">
          {[0, 1, 2].map((entry) => (
            <div
              key={entry}
              className="grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-4 py-4 md:grid-cols-[6.5rem_minmax(0,1fr)]"
            >
              <ShimmerBox className="m-1 aspect-square rounded-full" />
              <div className="space-y-2">
                <ShimmerBox className="h-5 rounded" />
                <ShimmerBox className="h-5 w-4/5 rounded" />
                <ShimmerBox className="h-4 w-28 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </WhileLoading>
  );
}
