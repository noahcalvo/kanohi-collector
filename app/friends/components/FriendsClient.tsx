"use client";

import { useEffect, useRef, useState } from "react";
import { FRIENDS } from "../../../lib/friends/words";
import type { FriendCard, FriendsPayload } from "../../../lib/types";
import { InlineNotice } from "../../components/InlineNotice";
import { useFriends } from "../../hooks/useFriends";
import { createSendRequests } from "../../lib/sendRequests";
import { sound } from "../../lib/sound/sound";
import FriendsLoading from "../loading";
import { CodeField } from "./CodeField";
import { FriendRow } from "./FriendRow";
import { NameField } from "./NameField";
import { YourCode } from "./YourCode";

const send = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body !== undefined && {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }),
});

export function FriendsClient({
  initialFriends,
  requestedAfter,
}: {
  initialFriends: FriendsPayload;
  /** The change id that came with the server data, see savedChanges.ts. */
  requestedAfter?: string;
}) {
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

  const youRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLElement>(null);

  if (outdated) return <FriendsLoading />;

  const saveName = (typed: string) => change("/api/friends/me", send("PATCH", { name: typed }));
  const addFriend = (typed: string) =>
    change("/api/friends", send("POST", { code: typed }), () => sound.play("named"));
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

      <section
        ref={youRef}
        aria-label={FRIENDS.yourName}
        tabIndex={-1}
        className="card space-y-5 p-4 focus:outline-none md:p-5"
      >
        {name === null || code === null ? (
          // The code and the rest come in the field's place.
          <NameField onSave={saveName} onSaved={() => youRef.current?.focus()} />
        ) : (
          <>
            <YourCode
              code={code}
              name={name}
              onSaveName={saveName}
              onChangeCode={() => change("/api/friends/code", send("POST"))}
            />
            {can_add ? (
              <CodeField onAdd={addFriend} />
            ) : (
              <p className="text-sm text-slate-600">{FRIENDS.needsMask}</p>
            )}
          </>
        )}
      </section>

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
