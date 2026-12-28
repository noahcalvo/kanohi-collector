// Where the scope is, and what it has found. Lengths are in units of the pack: 240 by 180.

export const PACK_WIDTH = 240;
export const PACK_HEIGHT = 180;

/** Where the middle of each mask is, how wide the masks are, and how they lie. */
export const MASK_SPOTS = [
  { x: 66, y: 98, roll: -7 },
  { x: 176, y: 92, roll: 6 },
] as const;
export const MASK_WIDTH = 112;

/** How far the scope sees, and how far it is to the outside of its ring. */
export const SCOPE_RADIUS = 47;
export const RING_RADIUS = 56;

/** A mask is found once the scope has been this close to its middle, for this long. */
const FIND_WITHIN = 34;
const FIND_MS = 380;
/** Its middle can go this far past the edge of the pack. */
const PAST_EDGE = 10;
/** Looking by itself, it leaves this share of the way each time `SEEK_MS` goes by. */
const SEEK_LEFT = 0.004;
const SEEK_MS = 700;

export interface Scope {
  x: number;
  y: number;
  /** How long it has rested on each mask. */
  rested: [number, number];
  mode: "drift" | "held" | "seeking";
  /** How long it has drifted. */
  ms: number;
}

export const SCOPE_START: Scope = { x: 52, y: 100, rested: [0, 0], mode: "drift", ms: 0 };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function foundMasks({ rested }: Scope): [boolean, boolean] {
  return [rested[0] >= FIND_MS, rested[1] >= FIND_MS];
}

/** Moves it to where the player's finger is. It stays there when they let go. */
export function holdScope(scope: Scope, x: number, y: number): Scope {
  return {
    ...scope,
    mode: "held",
    x: clamp(x, -PAST_EDGE, PACK_WIDTH + PAST_EDGE),
    y: clamp(y, -PAST_EDGE, PACK_HEIGHT + PAST_EDGE),
  };
}

/** Has it look for the masks by itself. */
export function seek(scope: Scope): Scope {
  return { ...scope, mode: "seeking" };
}

export function stepScope(scope: Scope, ms: number, calm: boolean): Scope {
  if (scope.mode === "drift") return calm ? scope : drift(scope, ms);
  if (scope.mode === "seeking" && calm) return { ...scope, rested: [FIND_MS, FIND_MS] };
  return rest(scope.mode === "seeking" ? approach(scope, ms) : scope, ms);
}

/** Shows that it can be moved. It finds nothing: that's for the player to do. */
function drift(scope: Scope, ms: number): Scope {
  const drifted = scope.ms + ms;
  const t = drifted / 1000;
  return {
    ...scope,
    ms: drifted,
    x: 50 + 16 * Math.sin(1.1 * t),
    y: 98 + 12 * Math.sin(1.7 * t),
  };
}

function approach(scope: Scope, ms: number): Scope {
  const next = foundMasks(scope).indexOf(false);
  if (next < 0) return scope;
  const share = 1 - SEEK_LEFT ** (ms / SEEK_MS);
  return {
    ...scope,
    x: scope.x + (MASK_SPOTS[next].x - scope.x) * share,
    y: scope.y + (MASK_SPOTS[next].y - scope.y) * share,
  };
}

function rest(scope: Scope, ms: number): Scope {
  const restedOn = (i: 0 | 1) => {
    const near = Math.hypot(scope.x - MASK_SPOTS[i].x, scope.y - MASK_SPOTS[i].y) < FIND_WITHIN;
    return scope.rested[i] + (near ? ms : 0);
  };
  return { ...scope, rested: [restedOn(0), restedOn(1)] };
}
