import { WhileLoading } from "../components/createScreen";
import { ShimmerBox } from "../components/ShimmerBox";

function Thumbs({ count, dots = false }: { count: number; dots?: boolean }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex w-[4.75rem] shrink-0 flex-col items-center gap-1.5">
          <ShimmerBox className="aspect-square w-full rounded-2xl" />
          <ShimmerBox className="h-3 w-12 rounded" />
          {dots && <ShimmerBox className="h-1.5 w-8 rounded-full" />}
        </div>
      ))}
    </>
  );
}

// The same boxes as the page, so nothing jumps.
export default function CollectionLoading() {
  return (
    <WhileLoading>
      <div className="space-y-6">
        <div className="-mt-3 flex gap-5">
          <ShimmerBox className="h-6 w-28 rounded" />
          <ShimmerBox className="h-6 w-28 rounded" />
        </div>
        {/* Room for the three lines under the masks not found yet. */}
        <div className="-mx-6 overflow-hidden px-6 pb-6 pt-1">
          <div className="mx-auto flex w-max gap-1">
            <Thumbs count={4} dots />
          </div>
        </div>
        <div className="mx-auto flex max-w-md flex-col items-center">
          <div className="flex aspect-square w-[min(70vw,300px,42dvh)] items-center justify-center">
            <ShimmerBox className="h-3/4 w-3/4 rounded-full" />
          </div>
          <ShimmerBox className="mt-1 h-8 w-28 rounded" />
          <ShimmerBox className="mt-2 h-6 w-20 rounded-full" />
          <div className="mt-9 flex min-h-24 gap-1">
            <Thumbs count={2} />
          </div>
          <ShimmerBox className="mt-4 h-[30px] w-full rounded" />
          <ShimmerBox className="mt-6 h-32 w-full rounded-2xl" />
        </div>
      </div>
    </WhileLoading>
  );
}
