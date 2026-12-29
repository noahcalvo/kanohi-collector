import { LOOK_GONE, NO_GIFT, NO_TIME, PACK_NOT_READY } from "../../lib/clientConstants";
import type { LookChoice } from "../../lib/types";
import { ApiError, wasRejected } from "./fetchJson";

/**
 * A pack open that failed but may have gone through. The server answers a repeated
 * `id` with the pack it already opened, so the next attempt must send the same one.
 */
export type PackRequest = {
  id: string;
  /** No answer came back, so an opened pack may be waiting to be seen. */
  lost: boolean;
  /** What the player chose about the look they were given, for a retry to send again. */
  choice?: LookChoice;
};

/** What to keep after the attempt with `id` failed. `kept` is what came before it. */
export function afterFailedOpen(
  kept: PackRequest | null,
  id: string,
  err: unknown,
  choice?: LookChoice,
): PackRequest | null {
  // The server looks for a pack this id opened before it says that one is gone.
  if (isLookGone(err)) return null;
  // This attempt did nothing, but an earlier one with the same id may have.
  if (wasRejected(err)) return kept && { ...kept, choice };
  if (err instanceof ApiError && err.status === 400) {
    // The server looks for an opened pack before it says none is ready. Any other 400
    // says nothing about an earlier attempt.
    return { id, lost: !hasNoPack(err) && Boolean(kept?.lost), choice };
  }
  return { id, lost: true, choice };
}

/** For when the player closes the dialog: the same pack comes back, for them to choose again. */
export function forgetChoice(kept: PackRequest | null): PackRequest | null {
  return kept && { id: kept.id, lost: kept.lost };
}

/** Whether the pack they chose about was opened somewhere else. */
export function isLookGone(err: unknown): boolean {
  return err instanceof ApiError && codeOf(err) === LOOK_GONE;
}

function hasNoPack(err: ApiError): boolean {
  return [PACK_NOT_READY, NO_GIFT, NO_TIME].some((code) => code === codeOf(err));
}

function codeOf(err: ApiError): unknown {
  return (err.body as { code?: unknown } | null)?.code;
}
