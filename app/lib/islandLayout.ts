import type { RegionKey } from "../../lib/exploration/regions";

// Where things are in the picture of the island, public/map/island.png. One pixel of the file
// is one cell. The picture came from map-art.py, beside the map's design.

export const ISLAND_SIZE = { width: 116, height: 152 };

/** The middle of each name, in cells. */
export const NAME_SPOT: Record<RegionKey, [number, number]> = {
  ta: [84, 109],
  ga: [94, 57],
  le: [52, 132],
  po: [64, 7],
  ko: [31, 95],
  onu: [23, 23],
};

/** The first row of a region with its outline, and the one after its last. */
export const EXTENT: Record<RegionKey, { top: number; bottom: number }> = {
  ta: { top: 53, bottom: 110 },
  ga: { top: 20, bottom: 78 },
  le: { top: 84, bottom: 146 },
  po: { top: 1, bottom: 45 },
  ko: { top: 38, bottom: 95 },
  onu: { top: 13, bottom: 53 },
};

// Each village with everything that changes in it: left, top, right, bottom. Where two boxes meet,
// the first one listed wins.
const VILLAGES: [RegionKey, number, number, number, number][] = [
  ["po", 40, 26, 74, 43],
  ["ga", 71, 32, 105, 52],
  ["onu", 11, 39, 44, 50],
  ["ko", 21, 68, 51, 86],
  ["ta", 69, 81, 100, 100],
  ["le", 39, 102, 72, 124],
];
// What the regions grew from as they were drawn: a place belongs to whichever is closest.
const SEEDS: [RegionKey, number, number][] = [
  ["po", 60, 24],
  ["po", 78, 18],
  ["onu", 26, 34],
  ["onu", 18, 30],
  ["ko", 36, 68],
  ["ko", 24, 72],
  ["ko", 46, 60],
  ["ga", 84, 46],
  ["ga", 76, 50],
  ["ga", 96, 56],
  ["ta", 84, 82],
  ["ta", 74, 74],
  ["le", 52, 110],
  ["le", 64, 124],
  ["le", 36, 104],
];
/** Further from every region than this is the open sea. */
const REACH = 26;

/** The region at a cell of the picture, or null out at sea. */
export function regionAt(x: number, y: number): RegionKey | null {
  const village = VILLAGES.find(
    ([, left, top, right, bottom]) => x >= left && x < right && y >= top && y < bottom,
  );
  if (village) return village[0];
  const [closest] = SEEDS.map(([key, a, b]) => ({ key, far: Math.hypot(x - a, (y - b) * 1.05) })).sort(
    (one, other) => one.far - other.far,
  );
  return closest.far <= REACH ? closest.key : null;
}

interface Span {
  top: number;
  bottom: number;
}

/** How far to move the picture so that a region isn't covered. Less than zero is up. */
export function slideFor(region: Span, free: Span): number {
  const up = Math.min(0, free.bottom - region.bottom);
  // If it doesn't fit, its top is what stays in view.
  return Math.max(up, free.top - region.top);
}
