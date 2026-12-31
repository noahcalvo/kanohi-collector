"use client";

import { useEffect, useRef, useState } from "react";
import { FRIENDS } from "../../../lib/friends/words";
import type { FriendCard, FriendInvite, FriendsPayload } from "../../../lib/types";
import { AddFriend } from "../../components/AddFriend";
import { InlineNotice } from "../../components/InlineNotice";
import { useFriendLink } from "../../hooks/useFriendLink";
import { useFriends } from "../../hooks/useFriends";
import { addFriend, saveFriendName, send } from "../../lib/friendChanges";
import { clearFriendCode } from "../../lib/friendLink";
import { createSendRequests } from "../../lib/sendRequests";
import FriendsLoading from "../loading";
import { CodeField } from "./CodeField";
import { FriendRow } from "./FriendRow";
import { NameField } from "./NameField";
import { YourCode } from "./YourCode";

export interface FriendsClientProps {
  initialFriends: FriendsPayload;
  /** The change id that came with the server data, see savedChanges.ts. */
  requestedAfter?: string;
  /** Whom the link belongs to that opened the page, or null if its code doesn't work. */
  invite?: FriendInvite | null;
}

export function FriendsClient({ initialFriends, requestedAfter, invite }: FriendsClientProps) {
  const {
    friends: { name, code, can_add, friends },
    outdated,
    refreshFriends,
    change,
    loading,
    error,
  } = useFriends({ initialFriends, requestedAfter });

  const [requests] = useState(createSendRequests);
  useEffect(() => requests.settle(friends), [requests, friends]);

  const link = useFriendLink(invite);
  const asking = can_add ? link.invite : null;
  const [badLink, setBadLink] = useState(invite === null);
  // Home doesn't need to ask any more. Without a mask, it asks once there is one.
  const answersLink = invite !== undefined && can_add;
  useEffect(() => {
    if (answersLink) clearFriendCode();
  }, [answersLink]);

  const youRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLElement>(null);

  if (outdated) return <FriendsLoading />;

  const saveName = (typed: string) => saveFriendName(change, typed);
  const addByCode = async (typed: string) => {
    const outcome = await addFriend(change, typed);
    if (outcome.saved) setBadLink(false);
    return outcome;
  };
  const answerLink = () => {
    link.answer();
    // Or loading the page again would ask again.
    window.history.replaceState(null, "", "/friends");
    // The card is gone, and focus with it.
    listRef.current?.focus({ preventScroll: true });
  };
  const sendPack = ({ id }: FriendCard) =>
    change(
      `/api/friends/${id}/pack`,
      send("POST", { client_request_id: requests.idFor(id) }),
      () => requests.sent(id),
    );
  const removeFriend = async ({ id }: FriendCard) => {
    const outcome = await change(`/api/friends/${id}`, send("DELETE"));
    // Their row is gone, and the sheet with it.
    if (outcome.saved) listRef.current?.focus({ preventScroll: true });
    return outcome;
  };

  return (
    <>
      {error && (
        <InlineNotice
          tone="error"
          message={error}
          actionLabel={loading ? "Retrying…" : "Retry"}
          actionDisabled={loading}
          onAction={refreshFriends}
        />
      )}

      {badLink && <InlineNotice tone="error" message={FRIENDS.badCode} />}
      {asking && <AddFriend invite={asking} change={change} onDone={answerLink} />}

      {/* The question has a field of its own for the name. */}
      {!(asking?.needs_name && name === null) && (
        <section
          ref={youRef}
          aria-label={FRIENDS.yourName}
          tabIndex={-1}
          className="card space-y-5 p-4 focus:outline-none md:p-5"
        >
          {name === null || code === null ? (
            // The code and the rest come in the field's place.
            <>
              <NameField onSave={saveName} onSaved={() => youRef.current?.focus()} />
              {link.invite && !can_add && (
                <p className="text-sm text-slate-600">{FRIENDS.needsMask}</p>
              )}
            </>
          ) : (
            <>
              <YourCode
                code={code}
                name={name}
                onSaveName={saveName}
                onChangeCode={() => change("/api/friends/code", send("POST"))}
              />
              {can_add ? (
                <CodeField onAdd={addByCode} />
              ) : (
                <p className="text-sm text-slate-600">{FRIENDS.needsMask}</p>
              )}
            </>
          )}
        </section>
      )}

      <section
        ref={listRef}
        aria-label={FRIENDS.title}
        tabIndex={-1}
        className="focus:outline-none"
      >
        {friends.length === 0 ? (
          <p className="px-4 text-center text-slate-600 text-balance">{FRIENDS.empty}</p>
        ) : (
          <ul className="space-y-3">
            {friends.map((friend) => (
              <li key={friend.id}>
                <FriendRow friend={friend} onSend={sendPack} onRemove={removeFriend} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
