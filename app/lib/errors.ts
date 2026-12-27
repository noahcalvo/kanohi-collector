import { ApiError } from "./fetchJson";

export function formatApiErrorMessage(
  err: unknown,
  fallback: string = "Unknown error",
): string {
  if (err instanceof ApiError) {
    if (err.requestId) return `${err.message} (ref ${err.requestId})`;
    return err.message;
  }

  // What fetch rejects with when it gets no answer. Each browser words it differently.
  if (err instanceof TypeError) return "Couldn't connect. Check your connection and try again.";

  if (err instanceof Error) return err.message;
  return fallback;
}
