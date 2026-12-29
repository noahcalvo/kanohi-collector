"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** UTC if the browser doesn't know: it then names a zone that it can't use itself. */
export function playersZone(): string {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  try {
    Intl.DateTimeFormat("en-US", { timeZone });
    return timeZone;
  } catch {
    return "UTC";
  }
}

const serversZone = () => "UTC";

/** The player's time zone. The server doesn't know it, so the first render is in UTC too. */
export function useTimeZone(): string {
  return useSyncExternalStore(never, playersZone, serversZone);
}
