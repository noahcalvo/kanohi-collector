import styles from "./Bay.module.css";

/** One pixel of the drawing. */
const PX = 4;
type Block = readonly [x: number, y: number, width: number, height: number, color: string];

// Far off in the morning mist, so it's all in the blues of the page.
const HULL = "#7f9db4";
const DECK = "#a9c0d1";
const ROOF = "#93aec2";
const POST = "#8aa5b9";

const FERRY: readonly Block[] = [
  [7, 0, 12, 1, ROOF],
  [6, 1, 14, 1, ROOF],
  [8, 2, 1, 4, POST],
  [17, 2, 1, 4, POST],
  [1, 6, 24, 1, DECK],
  [2, 7, 22, 1, HULL],
  [3, 8, 20, 1, HULL],
  [5, 9, 16, 1, HULL],
];
const LANDING: readonly Block[] = [
  [0, 6, 22, 1, DECK],
  [3, 7, 1, 6, POST],
  [11, 7, 1, 6, POST],
  [19, 7, 1, 6, POST],
  [20, 3, 1, 3, POST],
];
const BIRD: readonly Block[] = [
  [1, 0, 2, 1, "#5f7d94"],
  [0, 1, 4, 1, "#5f7d94"],
  [3, 0, 1, 1, "#e3b36a"],
];
/** Light on the water: where, how long, and how far behind the others. */
const RIPPLES = [
  [14, 4, 22],
  [44, 0, 34],
  [70, 7, 16],
  [28, 11, 26],
  [58, 14, 20],
] as const;

/**
 * The bay at Ga-Koro, with the little ferry a long way out, or tied up at the landing with a
 * bird on its roof. It moves once and comes to rest. Decoration: the words next to it say it all.
 */
export function Bay({ tied }: { tied: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative h-28 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_18%,black_82%,transparent)]"
    >
      <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-b from-[#c3dcea] to-transparent" />
      {RIPPLES.map(([left, down, width], i) => (
        <span
          key={left}
          className={`absolute h-0.5 rounded-full bg-white/80 ${styles.ripple}`}
          style={{
            left: `${left}%`,
            top: `${60 + down * 2.5}px`,
            width: `${width}%`,
            animationDelay: `${i * 260}ms`,
          }}
        />
      ))}
      {tied ? (
        <>
          <Drawing blocks={LANDING} className="absolute left-[14%] top-[26px]" />
          <div className={`absolute left-[calc(14%+92px)] top-[22px] ${styles.bob}`}>
            <Drawing blocks={FERRY} />
            <Drawing blocks={BIRD} className={`absolute -top-2 left-10 ${styles.land}`} />
          </div>
        </>
      ) : (
        <div className={`absolute left-[56%] top-[22px] ${styles.cross}`}>
          <Drawing blocks={FERRY} />
        </div>
      )}
    </div>
  );
}

function Drawing({ blocks, className = "" }: { blocks: readonly Block[]; className?: string }) {
  const width = Math.max(...blocks.map(([x, , w]) => x + w));
  const height = Math.max(...blocks.map(([, y, , h]) => y + h));
  return (
    <svg
      width={width * PX}
      height={height * PX}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className={className}
    >
      {blocks.map(([x, y, w, h, fill]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill={fill} />
      ))}
    </svg>
  );
}
