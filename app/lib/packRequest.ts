import { NO_GIFT, PACK_NOT_READY } from "../../lib/clientConstants";
import { ApiError, wasRejected } from "./fetchJson";

/**
 * A pack open that failed but may have gone through. The server answers a repeated
 * `id` with the pack it already opened, so the next attempt must send the same one.
 */
export type PackRequest = {
  id: string;
  /** No answer came back, so an opened pack may be waiting to be seen. */
  lost: boolean;
};

/** What to keep after the attempt with `id` failed. `kept` is what came before it. */
export function afterFailedOpen(
  kept: PackRequest | null,
  id: string,
  err: unknown,
): PackRequest | null {
  // This attempt did nothing, but an earlier one with the same id may have.
  if (wasRejected(err)) return kept;
  if (err instanceof ApiError && err.status === 400) {
    // The server looks for an opened pack before it says none is ready. Any other 400
    // says nothing about an earlier attempt.
    return { id, lost: !hasNoPack(err) && Boolean(kept?.lost) };
  }
  return { id, lost: true };
}

function hasNoPack(err: ApiError): boolean {
  const code = (err.body as { code?: unknown } | null)?.code;
  return code === PACK_NOT_READY || code === NO_GIFT;
}
