import type { FriendCard } from "../../lib/types";

/**
 * The ids of requests to send a pack, one for each friend. An answer can be lost after the
 * pack was saved, so trying again has to carry the same id, or it could send a second one.
 */
export function createSendRequests() {
  const ids = new Map<string, string>();
  return {
    idFor(friendId: string): string {
      const id = ids.get(friendId) ?? crypto.randomUUID();
      ids.set(friendId, id);
      return id;
    },
    sent(friendId: string) {
      ids.delete(friendId);
    },
    /** Where nothing can be sent now, whatever was tried is over. The next pack is another one. */
    settle(friends: FriendCard[]) {
      friends.forEach(({ id, send }) => {
        if (send.kind !== "ready") ids.delete(id);
      });
    },
  };
}
