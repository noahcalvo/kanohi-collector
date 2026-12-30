import type { Change, Outcome } from "../hooks/useChange";
import { sound } from "./sound/sound";

export const send = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body !== undefined && {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }),
});

export function saveFriendName(change: Change, name: string): Promise<Outcome> {
  return change("/api/friends/me", send("PATCH", { name }));
}

/** `typed` is a code, or a whole link with one. */
export function addFriend(change: Change, typed: string): Promise<Outcome> {
  return change("/api/friends", send("POST", { code: typed }), () => sound.play("named"));
}
