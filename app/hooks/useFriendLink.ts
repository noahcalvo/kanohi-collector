"use client";

import { useState } from "react";
import type { FriendInvite } from "../../lib/types";
import { isAnswered, putAway } from "../lib/friendLink";

/** Whom to ask about after opening a friend's link, until there's an answer. */
export function useFriendLink(invite: FriendInvite | null | undefined) {
  const [done, setDone] = useState(() => !invite || isAnswered(invite.code));
  const answer = () => {
    if (invite) putAway(invite.code);
    setDone(true);
  };
  return { invite: invite && !done ? invite : null, answer };
}
