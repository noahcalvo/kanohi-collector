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
  if (seconds < 60) return "Next pack in less than a minute";
  if (seconds < 3600) return `Next pack in ${Math.floor(seconds / 60)}m`;
  return `Next pack in ${formatCountdown(seconds)}`;
}
