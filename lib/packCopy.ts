import { formatCountdown } from "./countdown";

// What Home says about packs.

export const STORAGE_FULL_LINE = "Storage is full. Open a pack to start earning again.";

export function packHeadline(stored: number): string {
  if (stored <= 0) return "No packs yet";
  return stored === 1 ? "1 pack ready" : `${stored} packs ready`;
}

// Minutes are the finest unit, so the line stays quiet as the countdown ticks.
export function nextPackLine(seconds: number): string {
  if (seconds <= 0) return "Your next pack is almost here";
  return `Next pack in ${wait(seconds)}`;
}

export const CALL_TIME = "Call time forward";
/** The pack was opened, and its masks are saved. Only their answer got lost. */
export const CALL_LOST_LINE = "The pack you called is still waiting for you.";

export function callLine(left: number): string {
  return `Opens a pack right away. ${left} use${left === 1 ? "" : "s"} left.`;
}

export function againLine(seconds: number): string {
  return `You can call time forward again in ${seconds <= 0 ? "a moment" : wait(seconds)}`;
}

function wait(seconds: number): string {
  if (seconds < 60) return "less than a minute";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  return formatCountdown(seconds);
}
