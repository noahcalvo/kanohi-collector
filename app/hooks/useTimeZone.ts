"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};
const playersZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const serversZone = () => "UTC";

/** The player's time zone. The server doesn't know it, so the first render is in UTC too. */
export function useTimeZone(): string {
  return useSyncExternalStore(never, playersZone, serversZone);
}
