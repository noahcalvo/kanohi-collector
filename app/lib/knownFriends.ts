import { isCharacter } from "../../lib/company/cast";
import type { FriendsPayload } from "../../lib/types";

/** The Friends page's data without characters this version doesn't know, as `knownMe` does. */
export function knownFriends(payload: FriendsPayload): FriendsPayload {
  return {
    ...payload,
    friends: payload.friends.map((friend) => ({
      ...friend,
      joined: friend.joined.filter(isCharacter),
    })),
  };
}
