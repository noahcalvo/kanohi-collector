import { WhileLoading } from "../components/createScreen";
import { ShimmerBox } from "../components/ShimmerBox";

// The same boxes as the page, so little jumps.
export default function FriendsLoading() {
  return (
    <WhileLoading>
      <div className="card space-y-4 p-4 md:p-5">
        <ShimmerBox className="h-10 rounded-xl" />
        <ShimmerBox className="h-10 rounded-xl" />
        <ShimmerBox className="h-11 rounded-full" />
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((friend) => (
          <div key={friend} className="card flex items-center gap-4 p-3">
            <ShimmerBox className="h-14 w-14 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <ShimmerBox className="h-4 w-28 rounded" />
              <ShimmerBox className="h-3 w-20 rounded" />
            </div>
          </div>
        ))}
      </div>
    </WhileLoading>
  );
}
