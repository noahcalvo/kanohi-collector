import { CANT_EXPLORE, LOOK_WAITING } from "../../lib/clientConstants";
import { ApiError } from "./fetchJson";

/** What a player can put right themselves. They have no use for a reference. */
const PLAIN = [
  "BAD_CODE",
  "OWN_CODE",
  "ALREADY_FRIENDS",
  "NO_ROOM",
  "NO_MASK",
  "NO_NAME",
  LOOK_WAITING,
  CANT_EXPLORE,
];
/** Their messages are for developers. The page shows how things are now instead. */
const UNSPOKEN = ["NO_FRIEND", "CANT_SEND", "BAD_REQUEST"];

export function formatApiErrorMessage(
  err: unknown,
  fallback: string = "Unknown error",
): string {
  if (err instanceof ApiError) {
    if (err.requestId && !hasCode(err, PLAIN)) return `${err.message} (ref ${err.requestId})`;
    return err.message;
  }

  // What fetch rejects with when it gets no answer. Each browser words it differently.
  if (err instanceof TypeError) return "Couldn't connect. Check your connection and try again.";

  if (err instanceof Error) return err.message;
  return fallback;
}

/** An error about friends, or null if there's nothing to say about it. */
export function friendErrorMessage(err: unknown): string | null {
  return hasCode(err, UNSPOKEN) ? null : formatApiErrorMessage(err);
}

function hasCode(err: unknown, codes: string[]): boolean {
  if (!(err instanceof ApiError)) return false;
  const { code } = (err.body ?? {}) as { code?: unknown };
  return typeof code === "string" && codes.includes(code);
}
