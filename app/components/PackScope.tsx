"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import type { LookMask } from "../../lib/types";
import { loadRelief, type Relief } from "../lib/relief/mesh";
import { DARK_SHAPE } from "../lib/relief/view";
import {
  MASK_SPOTS,
  MASK_WIDTH,
  PACK_HEIGHT,
  PACK_WIDTH,
  RING_RADIUS,
  SCOPE_RADIUS,
  SCOPE_START,
  foundMasks,
  holdScope,
  seek,
  stepScope,
  type Scope,
} from "../lib/scope";
import { sound } from "../lib/sound/sound";
import { drawXray } from "../lib/xray";
import { maskShapeStyle } from "./ColoredMask";

export interface PackScopeHandle {
  /** Has the scope find the masks by itself. */
  lookForMe(): void;
}

/** After a pause, for example in another tab, the scope goes on from where it was. */
const LONGEST_FRAME_MS = 50;

/** The scope reaches this far past the pack. */
const AROUND = 60;
const FILM_WIDTH = PACK_WIDTH + 2 * AROUND;
const FILM_HEIGHT = PACK_HEIGHT + 2 * AROUND;
/** What CSS measures a circle's radius against. */
const FILM_SIZE = Math.hypot(FILM_WIDTH, FILM_HEIGHT) / Math.SQRT2;

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

const filmClip = ({ x, y }: Scope) =>
  `circle(${percent(SCOPE_RADIUS, FILM_SIZE)} at ` +
  `${percent(x + AROUND, FILM_WIDTH)} ${percent(y + AROUND, FILM_HEIGHT)})`;
const ringPlace = ({ x, y }: Scope) =>
  `translate(${percent(x - RING_RADIUS, 2 * RING_RADIUS)}, ` +
  `${percent(y - RING_RADIUS, 2 * RING_RADIUS)})`;

// Only the frames below move the scope, so these must stay the same from one render to the next.
const FILM: CSSProperties = {
  inset: `${percent(-AROUND, PACK_HEIGHT)} ${percent(-AROUND, PACK_WIDTH)}`,
  clipPath: filmClip(SCOPE_START),
};
const RING: CSSProperties = {
  width: percent(2 * RING_RADIUS, PACK_WIDTH),
  transform: ringPlace(SCOPE_START),
  boxShadow:
    "0 0 0 2px #8d99b8, inset 0 0 0 2px #8d99b8, 0 8px 18px rgb(15 23 42 / 0.28), " +
    "inset 0 0 18px rgb(56 189 248 / 0.45)",
};
const LENS: CSSProperties = { boxShadow: "0 0 0 2px #8d99b8" };
const PACK_IN_FILM: CSSProperties = {
  inset: `${percent(AROUND, FILM_HEIGHT)} ${percent(AROUND, FILM_WIDTH)}`,
};
const GLOW: CSSProperties = {
  filter: "drop-shadow(0 0 5px #e0f2fe) drop-shadow(0 0 9px #bae6fd)",
};

/**
 * The scope over a pack, and the X-rays it finds. It fills the pack it's put in. With `done`
 * it only shows the X-rays, as the player has already chosen.
 */
export const PackScope = forwardRef<
  PackScopeHandle,
  { masks: LookMask[]; calm: boolean; done: boolean; onFound: (count: number) => void }
>(function PackScope({ masks, calm, done, onFound }, handle) {
  const reliefs = useReliefs(masks);
  const scope = useRef(SCOPE_START);
  const filmRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState(() => foundMasks(SCOPE_START));
  const searching = !done && found.includes(false);

  const tell = useRef(onFound);
  useEffect(() => {
    tell.current = onFound;
  });

  useImperativeHandle(handle, () => ({
    lookForMe() {
      scope.current = seek(scope.current);
    },
  }));

  useEffect(() => {
    if (!searching) return;
    let last = performance.now();
    const frame = (now: number) => {
      const ms = Math.max(0, Math.min(now - last, LONGEST_FRAME_MS));
      last = now;
      const before = foundMasks(scope.current);
      scope.current = stepScope(scope.current, ms, calm);
      if (filmRef.current) filmRef.current.style.clipPath = filmClip(scope.current);
      if (ringRef.current) ringRef.current.style.transform = ringPlace(scope.current);

      const seen = foundMasks(scope.current);
      if (seen.join() !== before.join()) {
        const count = seen.filter(Boolean).length;
        setFound(seen);
        tell.current(count);
        // One after the other, even if both turn up at once.
        for (let had = before.filter(Boolean).length, i = had; i < count; i += 1) {
          sound.play("found", { progress: i, delay: (i - had) * 0.18 });
        }
      }
      if (seen.includes(false)) request = requestAnimationFrame(frame);
    };
    let request = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(request);
  }, [calm, searching]);

  const follow = (e: PointerEvent<HTMLDivElement>) => {
    // Moving the mouse away from "Look for me" doesn't stop it.
    if (!searching || (scope.current.mode === "seeking" && e.buttons === 0)) return;
    const pack = e.currentTarget.getBoundingClientRect();
    scope.current = holdScope(
      scope.current,
      ((e.clientX - pack.left) / pack.width) * PACK_WIDTH,
      ((e.clientY - pack.top) / pack.height) * PACK_HEIGHT,
    );
  };

  // The scope leaves once it has found both.
  const leaving = `transition-opacity duration-500 motion-reduce:transition-none ${searching ? "" : "opacity-0"}`;

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 ${searching ? "pointer-events-auto cursor-none touch-none" : ""}`}
      onPointerDown={(e) => {
        if (!searching || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        follow(e);
      }}
      onPointerMove={follow}
    >
      {masks.map(
        (mask, i) =>
          (done || found[i]) && (
            // A pack can hold the same mask twice.
            <div
              key={i}
              data-scope="found"
              className="pointer-events-none absolute inset-0 animate-reveal-fade motion-reduce:animate-none"
              style={GLOW}
            >
              <Xray maskId={mask.mask_id} relief={reliefs[i]} spot={i} />
            </div>
          ),
      )}

      {!done && (
        <>
          <div
            ref={filmRef}
            data-scope="film"
            className={`pointer-events-none absolute bg-white/35 ${leaving}`}
            style={FILM}
          >
            <div
              className="absolute bg-gradient-to-br from-[#f4faff] to-[#d9edfd]"
              style={PACK_IN_FILM}
            >
              {masks.map((mask, i) => (
                <Xray key={i} maskId={mask.mask_id} relief={reliefs[i]} spot={i} />
              ))}
            </div>
          </div>
          <div
            ref={ringRef}
            data-scope="ring"
            className={`pointer-events-none absolute left-0 top-0 aspect-square rounded-full border-[9px] border-[#f1f5fb] ${leaving}`}
            style={RING}
          >
            <div
              className="absolute -right-[17px] -top-[13px] h-[30px] w-[30px] rounded-full border-[7px] border-[#f1f5fb] bg-[#d6deeb]"
              style={LENS}
            />
          </div>
        </>
      )}
    </div>
  );
});

/** Undefined while it loads, null if it can't be drawn. */
type LoadedRelief = Relief | null | undefined;

function useReliefs(masks: LookMask[]): LoadedRelief[] {
  const [reliefs, setReliefs] = useState<LoadedRelief[]>([]);

  useEffect(() => {
    let current = true;
    setReliefs([]);
    masks.forEach(({ mask_id }, i) => {
      loadRelief(mask_id)
        .catch(() => null)
        .then((relief) => {
          if (!current) return;
          setReliefs((loaded) => masks.map((_, at) => (at === i ? relief : loaded[at])));
        });
    });
    return () => {
      current = false;
    };
  }, [masks]);

  return reliefs;
}

function Xray({ maskId, relief, spot }: { maskId: string; relief: LoadedRelief; spot: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (relief && canvasRef.current) drawXray(canvasRef.current, relief);
  }, [relief]);

  const { x, y, roll } = MASK_SPOTS[spot];
  const place: CSSProperties = {
    width: percent(MASK_WIDTH, PACK_WIDTH),
    height: percent(MASK_WIDTH, PACK_HEIGHT),
    left: percent(x - MASK_WIDTH / 2, PACK_WIDTH),
    top: percent(y - MASK_WIDTH / 2, PACK_HEIGHT),
    transform: `rotate(${roll}deg)`,
  };

  if (relief === null) {
    return (
      <div
        className="absolute"
        style={{ ...place, ...maskShapeStyle(maskId), background: DARK_SHAPE }}
      />
    );
  }
  return (
    <canvas ref={canvasRef} className="absolute [image-rendering:pixelated]" style={place} />
  );
}
