import { toDiscoverLine } from "../../lib/labels";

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

/** One shape for every mask the player hasn't found, with how many there are under it. */
export function UndiscoveredMasks({ count }: { count: number }) {
  return (
    <div className="w-[4.75rem] shrink-0 text-center">
      {/* The same box as a `<MaskThumb>`, but there's nothing to pick. */}
      <div className="rounded-2xl border-2 border-transparent bg-slate-50 p-1.5">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          shapeRendering="crispEdges"
          aria-hidden="true"
          className="block aspect-square w-full"
        >
          <path d={SILHOUETTE} className="fill-slate-400" />
          <path d={QUESTION_MARK} className="fill-white" />
        </svg>
      </div>
      {/* Two digits are a little wider than the box, so it's centered over both edges. */}
      <p className="mt-0.5 flex justify-center whitespace-nowrap text-xs text-slate-600">
        {toDiscoverLine(count)}
      </p>
    </div>
  );
}
