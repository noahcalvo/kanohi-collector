import { MASK_SHADES, maskColorKey } from "../../lib/colors";
import { isPale, maskFinish } from "../../lib/maskFinish";
import type { Rarity } from "../../lib/types";
import { fizzleAt, heldPose } from "./heldPose";
import { playedBy, startPace } from "./pace";
import { loadMesh, type ReliefMesh } from "./relief/mesh";
import { createReliefRenderer, type ReliefRenderer } from "./relief/renderer";
import { LEVEL, dragTilt, isLevel, nudgeTilt, settleTilt, type Tilt } from "./revealMotion";

// Draws the mask in the player's hand, on the Collection page and as the first one is chosen. The markup is HeldMask's, and
// its still picture shows whenever this can't. React never sets the styles that are set here.

export interface HeldLook {
  maskId: string;
  color: string;
  rarity: Rarity;
  transparent?: boolean;
}

export interface HeldMaskAnimator {
  /** The mask turns on from wherever the last one had got to. */
  show(look: HeldLook, calm: boolean): void;
  /** Loads masks that may be shown next, so the still picture needn't stand in for them. */
  prepare(maskIds: string[]): void;
  grab(): void;
  drag(dx: number, dy: number): void;
  release(): void;
  /** Tilts it by an arrow key. False if the key is another one. */
  nudge(key: string): boolean;
  /** Light crosses it once more, after a wait. */
  shimmer(delayMs: number): void;
  /** It comes apart and is gone. */
  fizzle(): void;
  /** The light and the fizzling go faster from here on. */
  hurry(): void;
  dispose(): void;
}

/**
 * Null if the browser can't draw it. `onLost` is called if it stops being able to, and
 * `onPlaced` each time a mask is on the canvas, or can't be.
 */
export function createHeldMask(
  root: HTMLElement,
  onLost: () => void,
  onPlaced?: () => void,
): HeldMaskAnimator | null {
  const part = (name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
  const mask = part("mask");
  const still = part("still");
  const shade = part("shade");

  // Its own canvas each time: one whose context was given back can't be used again.
  const canvas = document.createElement("canvas");
  canvas.className = "absolute inset-0 h-full w-full";
  canvas.style.visibility = "hidden";
  const created = createReliefRenderer(canvas, () => {
    dispose();
    onLost();
  });
  if (!created) return null;
  const renderer: ReliefRenderer = created;
  mask.prepend(canvas);

  const meshes = new Map<string, ReliefMesh>();
  const loading = new Map<string, Promise<ReliefMesh>>();
  let look: HeldLook | null = null;
  let calm = false;
  /** The mask on the canvas. Null while the still picture stands in. */
  let drawn: string | null = null;
  let swayFrom = 0;
  let shimmerFrom = 0;
  let fizzleFrom: number | null = null;
  // The time the light and the fizzling go by.
  let pace = startPace(0, false);
  let tilt: Tilt = LEVEL;
  let grabbed: Tilt | null = null;
  let width = root.clientWidth;
  let inView = true;
  let request = 0;
  let lastFrameAt: number | null = null;
  let disposed = false;

  function load(maskId: string): Promise<ReliefMesh> {
    const started = loading.get(maskId);
    if (started) return started;
    const promise = loadMesh(maskId).then((mesh) => {
      meshes.set(maskId, mesh);
      return mesh;
    });
    loading.set(maskId, promise);
    // So that picking it tries again.
    promise.catch(() => loading.delete(maskId));
    return promise;
  }

  const wake = () => {
    if (!request && !disposed && inView && drawn) request = requestAnimationFrame(frame);
  };

  function frame(now: number) {
    request = 0;
    if (disposed || !look) return;
    if (!grabbed) tilt = settleTilt(tilt, lastFrameAt === null ? 16 : now - lastFrameAt);
    const pose = heldPose({
      // A frame's time can be a little before the moment it was asked for.
      swayMs: Math.max(now - swayFrom, 0),
      shimmerMs: Math.max(playedBy(pace, now) - shimmerFrom, 0),
      tilt,
      calm,
    });
    const { gone, opacity } = fizzleAt(fizzleFrom === null ? null : Math.max(playedBy(pace, now) - fizzleFrom, 0), calm);
    renderer.draw(pose, calm ? 0 : now / 1000, gone);
    if (fizzleFrom !== null) canvas.style.opacity = String(opacity * (look.transparent ? 0.8 : 1));
    shade.style.transform = `translateX(${-pose.yaw * 14}px) scaleX(${0.72 + 0.28 * Math.cos(pose.yaw)})`;
    lastFrameAt = now;
    const fading = fizzleFrom !== null && opacity > 0;
    if (!calm || fading || (!grabbed && !isLevel(tilt))) wake();
    else lastFrameAt = null;
  }

  function place(mesh: ReliefMesh, { maskId, color, rarity, transparent }: HeldLook) {
    const now = performance.now();
    // The still picture faces the player, so what takes over from it does too.
    if (drawn === null) {
      swayFrom = now;
      tilt = LEVEL;
      grabbed = null;
    }
    shimmerFrom = playedBy(pace, now);
    drawn = maskId;
    renderer.setMask(mesh, MASK_SHADES[maskColorKey(color)], maskFinish(color, rarity));
    canvas.style.opacity = transparent ? "0.8" : "1";
    canvas.style.filter = isPale(color) ? "drop-shadow(0 5px 9px rgb(15 23 42 / 0.28))" : "none";
    // Drawn before it's seen, so the last mask doesn't show for a frame.
    cancelAnimationFrame(request);
    frame(now);
    canvas.style.visibility = "visible";
    still.style.visibility = "hidden";
    onPlaced?.();
  }

  const resized = new ResizeObserver(() => {
    width = root.clientWidth;
    renderer.resize(width);
    wake();
  });
  resized.observe(root);
  renderer.resize(width);

  const seen = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    lastFrameAt = null;
    wake();
  });
  seen.observe(root);

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(request);
    resized.disconnect();
    seen.disconnect();
    renderer.dispose();
    canvas.remove();
    still.style.visibility = "visible";
  }

  return {
    show(next, nextCalm) {
      const same = look?.maskId === next.maskId && look.color === next.color;
      look = next;
      calm = nextCalm;
      if (same && drawn) {
        wake();
        return;
      }
      const mesh = meshes.get(next.maskId);
      if (mesh) {
        place(mesh, next);
        return;
      }
      drawn = null;
      canvas.style.visibility = "hidden";
      still.style.visibility = "visible";
      load(next.maskId).then(
        (loaded) => {
          // Another one may have been picked while this was loading, or another color of it.
          if (!disposed && look?.maskId === next.maskId) place(loaded, look);
        },
        // The still picture stands in.
        () => onPlaced?.(),
      );
    },

    prepare(maskIds) {
      maskIds.forEach((maskId) => void load(maskId).catch(() => {}));
    },

    grab() {
      grabbed = tilt;
    },

    drag(dx, dy) {
      if (!grabbed) return;
      tilt = dragTilt(grabbed, dx, dy, width);
      wake();
    },

    release() {
      grabbed = null;
      wake();
    },

    nudge(key) {
      const next = nudgeTilt(tilt, key);
      if (!next) return false;
      tilt = next;
      wake();
      return true;
    },

    shimmer(delayMs) {
      shimmerFrom = playedBy(pace, performance.now()) + delayMs;
      wake();
    },

    fizzle() {
      fizzleFrom = playedBy(pace, performance.now());
      wake();
    },

    hurry() {
      const now = performance.now();
      pace = startPace(now, true, playedBy(pace, now));
    },

    dispose,
  };
}
