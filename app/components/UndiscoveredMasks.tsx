import { undiscoveredLine } from "../../lib/labels";

// How far each row of pixels is from the edge: a brow, cheeks and a narrow chin. It's no mask
// in the game, so it gives none away.
const INSETS = [
  10, 8, 6, 5, 4, 3, 3, 2, 2, 2, 2, 3, 5, 5, 5, 4, 3, 2, 2, 2, 2, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10, 11,
];
const SIZE = INSETS.length;

const QUESTION = [
  "..######..",
  ".########.",
  "###....###",
  "###....###",
  ".......###",
  "......###.",
  ".....###..",
  "....###...",
  "....###...",
  "....###...",
  "..........",
  "....###...",
  "....###...",
  "....###...",
];
const QUESTION_AT = { x: 11, y: 8 };

const run = (x: number, y: number, width: number) => `M${x} ${y}h${width}v1h-${width}z`;
const SILHOUETTE = INSETS.map((inset, y) => run(inset, y, SIZE - 2 * inset)).join("");
const QUESTION_MARK = QUESTION.flatMap((row, y) =>
  Array.from(row, (pixel, x) =>
    pixel === "#" ? run(QUESTION_AT.x + x, QUESTION_AT.y + y, 1) : "",
  ),
).join("");

/** The gray shape with a question mark, as wide as the box it's in. */
export function UndiscoveredShape() {
  return (
    <svg
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="block aspect-square w-full"
    >
      <path d={SILHOUETTE} className="fill-slate-400" />
      <path d={QUESTION_MARK} className="fill-white" />
    </svg>
  );
}

/** One shape for every mask the player hasn't found, with a line that changes as they find more. */
export function UndiscoveredMasks({ count }: { count: number }) {
  return (
    <div className="w-[4.75rem] shrink-0 text-center">
      {/* The same width as a `<MaskThumb>`, so the gaps match, but there's nothing to pick. */}
      <div className="rounded-2xl border-2 border-transparent p-1.5">
        <UndiscoveredShape />
      </div>
      <p className="mt-0.5 text-balance text-xs text-slate-600">{undiscoveredLine(count)}</p>
    </div>
  );
}
