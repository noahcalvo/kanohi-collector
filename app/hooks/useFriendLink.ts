"use client";

import { useState } from "react";
import type { FriendInvite } from "../../lib/types";
import { isAnswered, putAway } from "../lib/friendLink";

/** Whom to ask about after opening a friend's link, until there's an answer. */
export function useFriendLink(invite: FriendInvite | null | undefined) {
  // The page can be open before the server says whose link it was.
  const [answered, setAnswered] = useState<string | null>(null);
  const answer = () => {
    if (!invite) return;
    putAway(invite.code);
    setAnswered(invite.code);
  };
  const asking = invite && invite.code !== answered && !isAnswered(invite.code);
  return { invite: asking ? invite : null, answer };
}
