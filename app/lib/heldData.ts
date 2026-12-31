import type { FriendsPayload, MePayload, StatusPayload } from "../../lib/types";
import { knownFriends } from "./knownFriends";
import { latestMe } from "./latestMe";
import { isOutdated, isSaving } from "./savedChanges";

/**
 * The player's data as this tab last got it, so that the next page can open with it at once
 * instead of waiting for the server. It's never given out if a change was saved since, or is
 * being saved. Only effects and event handlers write to it, so the server never holds anyone's.
 * See docs/CACHE_STRATEGY.md.
 */
interface Held<T> {
  value: T;
  /** The change it was requested after, see savedChanges.ts. */
  requestedAfter: string | undefined;
  at: number;
}

/** What a page's own data says about the player besides the payloads. */
export interface Account {
  isGuest: boolean;
}

interface HeldData {
  me?: Held<MePayload>;
  status?: Held<StatusPayload>;
  friends?: Held<FriendsPayload>;
  account?: Account;
  /** Home has nothing about the tutorial left to say. */
  tutorialOver?: boolean;
}

let held: HeldData = {};

type After = string | null | undefined;
const hold = <T>(value: T, after: After): Held<T> => ({
  value,
  requestedAfter: after ?? undefined,
  at: Date.now(),
});

/** `after` is the latest change when the data was requested. */
export function holdMe(me: MePayload, after: After): void {
  held.me = hold(latestMe(held.me?.value ?? null, me), after);
}
export function holdStatus(status: StatusPayload, after: After): void {
  held.status = hold(status, after);
}
export function holdFriends(friends: FriendsPayload, after: After): void {
  held.friends = hold(knownFriends(friends), after);
}
export function holdAccount(account: Account): void {
  held.account = account;
}
export function holdTutorialOver(over: boolean): void {
  held.tutorialOver = over;
}

/** Someone may sign in or out, or start over. */
export function forgetHeld(): void {
  held = {};
}

const current = <T>(kept: Held<T> | undefined): Held<T> | null =>
  kept && !isSaving() && !isOutdated(kept.requestedAfter) ? kept : null;

export interface HeldPlayer extends Account {
  me: MePayload;
  requestedAfter: string | undefined;
}

export function heldPlayer(): HeldPlayer | null {
  const me = current(held.me);
  if (!me || !held.account) return null;
  return { ...held.account, me: me.value, requestedAfter: me.requestedAfter };
}

export function heldFriends(): { friends: FriendsPayload; requestedAfter: string | undefined } | null {
  const friends = current(held.friends);
  return friends && { friends: friends.value, requestedAfter: friends.requestedAfter };
}

/** For Home, which waits for the server if it has a scene to play or a pack may have come. */
export function heldHome(): (HeldPlayer & { status: StatusPayload }) | null {
  const player = heldPlayer();
  const kept = current(held.status);
  if (!player || !kept || !held.tutorialOver || player.me.scenes.length > 0) return null;
  const status = statusAfter(kept.value, (Date.now() - kept.at) / 1000);
  return status && { ...player, status };
}

/** The status some seconds later, or null if a pack or a use of Vahi has come since. */
export function statusAfter(status: StatusPayload, passed: number): StatusPayload | null {
  const seconds = Math.max(0, Math.floor(passed));
  const calls = status.time_calls;
  const packIn = status.time_to_next_pack;
  if (packIn !== null && packIn <= seconds) return null;
  if (calls?.next_in_seconds != null && calls.next_in_seconds <= seconds) return null;
  return {
    ...status,
    time_to_ready: Math.max(0, status.time_to_ready - seconds),
    time_to_next_pack: packIn === null ? null : packIn - seconds,
    time_calls:
      calls?.next_in_seconds != null
        ? { ...calls, next_in_seconds: calls.next_in_seconds - seconds }
        : calls,
  };
}
