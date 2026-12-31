"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { character } from "../../../lib/company/cast";
import {
  FRIENDS,
  ageLine,
  favoritesLine,
  joinedLine,
  levelLine,
  removeAsk,
  sendLine,
} from "../../../lib/friends/words";
import { foundLine } from "../../../lib/labels";
import type { CharacterId, FriendCard, SendState } from "../../../lib/types";
import { Button } from "../../components/Button";
import { Crab } from "../../components/Crab";
import { FriendHead } from "../../components/FriendHead";
import { ColorDots } from "../../components/MaskThumb";
import { Sheet, SheetClose } from "../../components/Sheet";
import { useAction } from "../../hooks/useAction";
import type { Outcome } from "../../hooks/useChange";
import { AskFirst } from "./AskFirst";
import { ErrorLine } from "./ErrorLine";

export interface FriendActions {
  onSend: (friend: FriendCard) => Promise<Outcome>;
  onRemove: (friend: FriendCard) => Promise<Outcome>;
}

type Props = { friend: FriendCard } & FriendActions;

export function FriendSheet({ onClose, ...props }: Props & { onClose: () => void }) {
  return (
    <Sheet label={props.friend.name} placement="bottom" onClose={onClose}>
      <div className="relative">
        <SheetClose onClose={onClose} />
        <FriendDetails {...props} />
      </div>
    </Sheet>
  );
}

/** How a friend's island is going, and what you can do for them. */
export function FriendDetails({ friend, onSend, onRemove }: Props) {
  return (
    <div className="flex flex-col items-center pt-2 text-center">
      <FriendHead worn={friend.worn} eyeColor={friend.eye_color} size="xl" />
      <h2 className="mt-2 px-10 text-xl font-semibold tracking-tight [overflow-wrap:anywhere]">
        <bdi>{friend.name}</bdi>
      </h2>
      <p className="text-slate-700">{levelLine(friend.level)}</p>
      <p className="mt-1 text-sm text-slate-600">{ageLine(friend.days)}</p>
      {friend.joined.length > 0 && (
        <div className="mt-3 flex justify-center">
          <JoinedDots joined={friend.joined} />
        </div>
      )}
      <p className="mt-3 text-sm text-slate-600">{foundLine(friend.masks_found, "mask")}</p>
      {friend.favorites.length > 0 && (
        <p className="text-sm text-slate-600">{favoritesLine(friend.favorites)}</p>
      )}
      <SendPack friend={friend} onSend={onSend} />
      <div className="mt-3 flex w-full justify-center">
        <AskFirst
          label={FRIENDS.remove}
          question={removeAsk(friend.name)}
          onYes={() => onRemove(friend)}
        />
      </div>
    </div>
  );
}

/** Who has joined a friend. Two dots can look the same, so the names are there in words. */
export function JoinedDots({ joined }: { joined: CharacterId[] }) {
  if (joined.length === 0) return null;
  return (
    <span role="img" aria-label={joinedLine(joined)} className="block">
      <ColorDots size="md" colors={joined.map((id) => character(id).color!)} />
    </span>
  );
}

function SendPack({ friend, onSend }: Pick<Props, "friend" | "onSend">) {
  const [sent, setSent] = useState(false);
  const { run, busy, error } = useAction();
  const answerRef = useRef<HTMLDivElement>(null);
  const now = new Date();
  const state = stateNow(friend.send, now);
  const canSend = state.kind === "ready" && !sent;
  const line = sendLine(state, friend.name, now);

  // The answer takes the button's place, and its focus.
  const couldSend = useRef(canSend);
  useEffect(() => {
    if (couldSend.current && !canSend) answerRef.current?.focus();
    couldSend.current = canSend;
  }, [canSend]);

  if (canSend) {
    return (
      <div className="mt-5">
        <Button
          busy={busy}
          onClick={async () => {
            if (await run(() => onSend(friend))) setSent(true);
          }}
        >
          {FRIENDS.send}
        </Button>
        <ErrorLine message={error} />
      </div>
    );
  }
  if (!sent && !line) return null;
  return (
    <div ref={answerRef} tabIndex={-1} className="mt-5 focus:outline-none">
      {sent && (
        <p className="flex items-center justify-center gap-1.5 font-semibold">
          <Crab size="xs" />
          {FRIENDS.sent}
        </p>
      )}
      {state.kind === "account" ? (
        <Link href="/sign-up" className="text-sm underline">
          {line}
        </Link>
      ) : (
        line && <p className="text-sm text-slate-600 [overflow-wrap:anywhere]">{line}</p>
      )}
    </div>
  );
}

/** A page that was left open can outlast the days between two packs. The server has the last word. */
function stateNow(send: SendState, now: Date): SendState {
  return send.kind === "resting" && new Date(send.until) <= now ? { kind: "ready" } : send;
}
