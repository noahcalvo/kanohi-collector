import { FRIENDS, friendPackLine } from "../../lib/friends/words";
import { CrabWaiting, type CrabCardProps } from "./CrabCard";

/** The crab with a pack from a friend, signed with the name they had when they sent it. */
export function FriendPackCard({ opened, ...props }: CrabCardProps) {
  return (
    <CrabWaiting {...props} line={friendPackLine(opened)}>
      {props.gift.from && (
        <p className="mt-1.5 text-[13px] text-slate-600 [overflow-wrap:anywhere]">
          {FRIENDS.sentBy} <bdi>{props.gift.from}</bdi>
        </p>
      )}
    </CrabWaiting>
  );
}
