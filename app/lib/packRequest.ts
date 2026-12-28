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
  return { id, lost: !(err instanceof ApiError && err.status === 400) };
}
