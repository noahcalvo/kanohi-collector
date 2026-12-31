"use client";

import { levelLine } from "../../../lib/friends/words";
import type { FriendCard } from "../../../lib/types";
import { FriendHead } from "../../components/FriendHead";
import { usePopup } from "../../hooks/usePopup";
import { FriendSheet, JoinedDots, type FriendActions } from "./FriendSheet";

/** A friend in the list. A tap opens their sheet. */
export function FriendRow({ friend, ...actions }: { friend: FriendCard } & FriendActions) {
  const { open, show, close, triggerRef } = usePopup();
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        onClick={show}
        className="card flex w-full items-center gap-4 p-3 pr-5 text-left transition ease-out hover:bg-white active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
      >
        <FriendHead worn={friend.worn} eyeColor={friend.eye_color} size="xs" />
        <span className="min-w-0 flex-1 space-y-1.5">
          <bdi className="block font-semibold [overflow-wrap:anywhere]">{friend.name}</bdi>
          <JoinedDots joined={friend.joined} />
        </span>
        <span className="shrink-0 text-sm text-slate-600">{levelLine(friend.level)}</span>
      </button>
      {open && <FriendSheet friend={friend} {...actions} onClose={close} />}
    </>
  );
}
