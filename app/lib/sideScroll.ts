/** Where a row that scrolls sideways is. Only what an element already knows about itself. */
export interface RowPosition {
  scrollLeft: number;
  clientWidth: number;
  scrollWidth: number;
}

const rangeOf = ({ clientWidth, scrollWidth }: RowPosition) => Math.max(0, scrollWidth - clientWidth);

/** Whether there's something to see on either side. Browsers stop up to a pixel or two short. */
export function sidesLeft(row: RowPosition): { before: boolean; after: boolean } {
  return { before: row.scrollLeft > 2, after: rangeOf(row) - row.scrollLeft > 2 };
}

/** How far along the row is, from 0 to 1. Exactly those at its ends. */
export function alongRow(row: RowPosition): number {
  const { before, after } = sidesLeft(row);
  if (!before) return 0;
  return after ? row.scrollLeft / rangeOf(row) : 1;
}

/** Which end a dragged row settles at: on to the next after a quarter of the way, else back. */
export function restAfterDrag(from: number, row: RowPosition): number {
  const range = rangeOf(row);
  const moved = row.scrollLeft - from;
  if (Math.abs(moved) >= range / 4) return moved > 0 ? range : 0;
  return from > range / 2 ? range : 0;
}
