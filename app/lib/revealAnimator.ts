import { MASK_SHADES, maskColorKey, type MaskColor } from "../../lib/colors";
import { maskFinish, sparkleGapMs } from "../../lib/maskFinish";
import type { DrawResultItem } from "../../lib/types";
import { CLOSED, stageMs, type PackReveal } from "./packReveal";
import { CLOSED_TEAR, finishesTear, swipeFor, tearAt, type Tear } from "./packTear";
import { loadMesh, type ReliefMesh } from "./relief/mesh";
import { createReliefRenderer, type ReliefRenderer } from "./relief/renderer";
import { EYE, HALF_VIEW, project, type Vec3 } from "./relief/view";
import {
  CALM_MS,
  CATCH_UP_MS,
  LEVEL,
  calmPose,
  clamp,
  dragTilt,
  easeOut,
  isLevel,
  joinTurn,
  limitTurn,
  maskPose,
  mixFrames,
  nudgeTilt,
  risePose,
  settleTilt,
  smooth,
  type MaskFrame,
  type RisePose,
  type Tilt,
} from "./revealMotion";

// Moves the pack and the mask, frame by frame. The markup is PackRevealScene's; the parts are
// found by their data-part. React never sets the styles that are set here.

interface TearRun {
  from: number;
  to: 0 | 1;
  startedAt: number;
  ms: number;
}

interface Sparkle {
  element: HTMLElement;
  startsAt: number;
  point: Vec3 | null;
}

const SPARKLE_MS = 900;
/** Half the size of a sparkle on the page. */
const SPARKLE_HALF = 7.5;
/** Colors that would melt into the pale page. Only these get a shadow: it slows every frame. */
const PALE: MaskColor[] = ["white", "light gray"];

export interface RevealAnimator {
  /** Follows the reveal to a new stage. */
  show(reveal: PackReveal, masks: DrawResultItem[], calm: boolean): void;
  /** A finger goes down on the pack, moves by `dx` pixels, and lifts. True if that opens it. */
  grabPack(): void;
  pullPack(dx: number): boolean;
  releasePack(): boolean;
  /** Tears it the rest of the way. */
  openPack(): void;
  grabMask(): void;
  dragMask(dx: number, dy: number): void;
  releaseMask(): void;
  /** Tilts the mask by an arrow key. False if the key is another one. */
  nudgeMask(key: string): boolean;
  dispose(): void;
}

export function createRevealAnimator(
  root: HTMLElement,
  { onTear, onTorn }: {
    /** Where the tear is now, 0 to 1. Also called as a finger takes hold. */
    onTear: (progress: number) => void;
    onTorn: () => void;
  },
): RevealAnimator {
  const part = (name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
  const mask = part("mask");
  const shade = part("shade");
  const pack = part("pack");
  const rock = part("rock");
  const packKept = part("top-kept");
  const packTorn = part("top-torn");
  const beam = part("beam");
  const slit = part("slit");
  const sparkles: Sparkle[] = Array.from(
    root.querySelectorAll<HTMLElement>('[data-part="sparkle"]'),
    (element, i) => ({ element, startsAt: i * 700, point: null }),
  );

  let reveal = CLOSED;
  let masks: DrawResultItem[] = [];
  let calm = false;
  let startedAt = 0;
  let width = root.clientWidth;

  // The mask on stage: which one, and what it was doing when this stage began.
  let shown = -1;
  let last: MaskFrame | null = null;
  let from: MaskFrame | null = null;
  let fromMask = -1;
  let packOpacity = 1;
  let packFrom = 1;
  let shadeOpacity = 0;
  let shadeFrom = 0;

  let renderer: ReliefRenderer | null = null;
  let canvas: HTMLCanvasElement | null = null;
  const meshes: Array<ReliefMesh | undefined> = [];
  /** Whether the mask on stage is the relief. Decided as it comes on, so it never changes halfway. */
  let inRelief = false;

  let tear: Tear = CLOSED_TEAR;
  let tearRun: TearRun | null = null;
  let grabbedTear = 0;
  let tilt: Tilt = LEVEL;
  let grabbedTilt: Tilt | null = null;

  let request = 0;
  let lastFrameAt: number | null = null;
  let disposed = false;

  const wake = () => {
    if (!request && !disposed) request = requestAnimationFrame(frame);
  };

  // ---------- What's on stage ----------

  function prepare() {
    canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 h-full w-full";
    renderer = createReliefRenderer(canvas, () => {
      dropRelief();
      wake();
    });
    if (!renderer) {
      canvas = null;
      return;
    }
    canvas.style.visibility = "hidden";
    mask.prepend(canvas);
    renderer.resize(width);
    masks.forEach((item, i) => {
      loadMesh(item.mask_id).then(
        (mesh) => {
          if (!disposed) meshes[i] = mesh;
        },
        // The still picture stands in.
        () => {},
      );
    });
  }

  function dropRelief() {
    renderer?.dispose();
    renderer = null;
    canvas?.remove();
    canvas = null;
    inRelief = false;
  }

  function putOnStage(index: number) {
    if (shown === index) return;
    shown = index;
    const item = masks[index];
    const mesh = meshes[index];
    inRelief = Boolean(renderer && mesh);
    if (renderer && mesh) {
      const shades = MASK_SHADES[maskColorKey(item.color)];
      renderer.setMask(mesh, shades, maskFinish(item.color, item.rarity));
    }
    sparkles.forEach((sparkle) => {
      sparkle.startsAt = performance.now() + Math.random() * 1800;
      sparkle.point = null;
    });
  }

  // ---------- Drawing ----------

  function drawMask(pose: MaskFrame, now: number) {
    last = pose;
    mask.style.opacity = String(pose.opacity);
    mask.style.transform = `translateY(${pose.y * 100}%) scale(${pose.scale}) rotate(${pose.roll}deg)`;
    // It comes with the color, so the dark shape doesn't give the color away.
    mask.style.filter =
      pose.flood > 0 && PALE.includes(maskColorKey(masks[shown]?.color))
        ? `drop-shadow(0 5px 9px rgb(15 23 42 / ${0.28 * pose.flood}))`
        : "none";
    if (canvas) canvas.style.visibility = inRelief ? "visible" : "hidden";

    root.querySelectorAll<HTMLElement>('[data-part="still"]').forEach((still, i) => {
      const visible = i === shown && !inRelief;
      still.style.visibility = visible ? "visible" : "hidden";
      if (!visible) return;
      const degrees = (radians: number) => `${(radians * 180) / Math.PI}deg`;
      still.style.transform =
        `perspective(${(EYE / (HALF_VIEW * 2)) * width}px) ` +
        `rotateX(${degrees(-pose.pitch)}) rotateY(${degrees(pose.yaw)}) scale(${pose.zoom})`;
      const [dark, color] = Array.from(still.children) as HTMLElement[];
      // Each covers what the other doesn't: through Kaukau, the dark would show.
      dark.style.clipPath = `inset(0 0 ${pose.flood * 100}% 0)`;
      color.style.clipPath = `inset(${(1 - pose.flood) * 100}% 0 0 0)`;
    });

    if (inRelief && renderer && canvas) {
      // Kaukau is see-through, once there is a color to see through.
      canvas.style.opacity = masks[shown]?.transparent ? String(1 - 0.2 * pose.flood) : "1";
      renderer.draw(pose, calm ? 0 : now / 1000);
    }
  }

  function drawPack(rise: RisePose["pack"], lift: number) {
    packOpacity = rise.opacity;
    pack.style.visibility = rise.opacity > 0 ? "visible" : "hidden";
    pack.style.opacity = String(rise.opacity);
    pack.style.transform = `translate(-50%, ${-50 + rise.y * 100}%) rotate(${rise.roll}deg)`;
    drawTear(lift);
    if (lift > 0) {
      beam.style.opacity = String(rise.beam);
      slit.style.opacity = String(rise.slit);
    }
  }

  /** The top comes away from one side, and light shows where it has. `lift` is how far it has flown. */
  function drawTear(lift = 0) {
    const { progress } = tear;
    const side = tear.side ?? 1;
    const fromLeft = side > 0;
    const torn = progress * 100;
    packKept.style.clipPath = fromLeft ? `inset(0 0 0 ${torn}%)` : `inset(0 ${torn}% 0 0)`;
    packTorn.style.clipPath = fromLeft
      ? `inset(0 ${100 - torn}% 0 0)`
      : `inset(0 0 0 ${100 - torn}%)`;
    packTorn.style.transformOrigin = `${fromLeft ? torn : 100 - torn}% 100%`;
    packTorn.style.transform =
      `translate(${side * lift * 26}px, ${-lift * 90}px) ` +
      `rotate(${side * (progress * 13 + lift * 16)}deg)`;
    packTorn.style.opacity = String(1 - lift);
    slit.style.clipPath = fromLeft
      ? `inset(-20% ${100 - torn}% -20% 0)`
      : `inset(-20% 0 -20% ${100 - torn}%)`;
    slit.style.opacity = String(clamp(progress * 3));
    beam.style.clipPath = fromLeft
      ? `polygon(0 100%, ${torn}% 100%, ${torn * 1.12}% 0, -14% 0)`
      : `polygon(${100 - torn}% 100%, 100% 100%, 114% 0, ${100 - torn * 1.12}% 0)`;
    beam.style.opacity = String(clamp(progress * 1.1));
  }

  function drawShade(opacity: number, yaw: number) {
    shadeOpacity = opacity;
    shade.style.opacity = String(opacity);
    shade.style.transform = `translateX(${-yaw * 14}px) scaleX(${0.72 + 0.28 * Math.cos(yaw)})`;
  }

  function drawSparkles(pose: MaskFrame, now: number) {
    const item = masks[shown];
    const gap = item && !calm && reveal.stage === "shown" ? sparkleGapMs(item.rarity) : null;
    const rim = meshes[shown]?.rim;
    sparkles.forEach((sparkle) => {
      const k = (now - sparkle.startsAt) / SPARKLE_MS;
      if (gap === null || !rim?.length || k < 0) {
        sparkle.element.style.opacity = "0";
        return;
      }
      if (k > 1) {
        sparkle.element.style.opacity = "0";
        sparkle.startsAt = now + 500 + Math.random() * gap;
        sparkle.point = null;
        return;
      }
      sparkle.point ??= rim[Math.floor(Math.random() * rim.length)];
      const { x, y } = project(sparkle.point, pose, pose.zoom);
      const glow = Math.sin(Math.PI * k);
      // Three sizes, not a smooth swell: it's a pixel sparkle.
      const size = glow > 0.66 ? 1.2 : glow > 0.33 ? 0.8 : 0.5;
      sparkle.element.style.opacity = String(glow);
      sparkle.element.style.transform =
        `translate(${x * width - SPARKLE_HALF}px, ${y * width - SPARKLE_HALF}px) scale(${size})`;
    });
  }

  // ---------- Frames ----------

  function runTear(now: number) {
    if (!tearRun) return;
    const k = clamp((now - tearRun.startedAt) / tearRun.ms);
    const eased = tearRun.to === 1 ? smooth(k) : easeOut(k);
    tear = { ...tear, progress: tearRun.from + (tearRun.to - tearRun.from) * eased };
    drawTear();
    onTear(tear.progress);
    if (k < 1) return;
    const opened = tearRun.to === 1;
    tearRun = null;
    if (opened) onTorn();
    else tear = CLOSED_TEAR;
  }

  function frame(now: number) {
    request = 0;
    if (disposed) return;
    const { stage, index } = reveal;
    const elapsed = Math.max(now - startedAt, 0);
    const duration = stageMs(reveal);
    const place = { y: 0, scale: 1, roll: 0, opacity: 1 };

    runTear(now);

    if (stage === "rise") {
      tear = { progress: 1, side: tear.side ?? 1 };
      const { mask: at, pack: packAt, shade: shadeAt } = risePose(
        clamp(elapsed / (duration ?? 1)),
        index > 0,
      );
      putOnStage(at.leaving ? index - 1 : index);
      const pose = maskPose(stage, elapsed, duration, calm);
      const turn = at.leaving && from ? from : { ...pose, ...limitTurn(pose, LEVEL) };
      drawMask({ ...turn, y: at.y, scale: at.scale, roll: at.roll, opacity: at.opacity }, now);
      drawPack(packAt, packAt.top);
      drawShade(shadeAt, turn.yaw);
    } else if (stage === "guess") {
      putOnStage(index);
      const pose = maskPose(stage, elapsed, duration, calm);
      const guess = { ...pose, ...limitTurn(pose, LEVEL), ...place };
      drawMask(guess, now);
      hidePack();
      drawShade(1, guess.yaw);
    } else if (stage === "turn") {
      const pose = maskPose(stage, elapsed, duration, calm);
      const turn = { ...pose, ...limitTurn(pose, LEVEL), ...place };
      // A tap may have brought it here from the middle of the rise.
      const { frame: at, leaving } = from
        ? joinTurn(from, turn, elapsed, fromMask !== index)
        : { frame: turn, leaving: false };
      putOnStage(leaving ? fromMask : index);
      drawMask(at, now);
      clearPack(elapsed, at.yaw);
    } else if (stage === "shown") {
      if (!grabbedTilt) tilt = settleTilt(tilt, lastFrameAt === null ? 16 : now - lastFrameAt);
      const pose = maskPose(stage, elapsed, duration, calm);
      let next: MaskFrame = { ...pose, ...limitTurn(pose, tilt), ...place };
      if (calm) {
        const { opacity, leaving } = calmPose(elapsed);
        if (leaving && index === 0) next.opacity = 0;
        else next.opacity = opacity;
        putOnStage(leaving && index > 0 ? index - 1 : index);
        if (leaving && index === 0) fadePack(opacity);
        else hidePack();
        drawShade(next.opacity, next.yaw);
      } else {
        // Straight on from the turn, unless the page was hidden and drew none of it.
        putOnStage(index);
        const k = easeOut(clamp(elapsed / CATCH_UP_MS));
        if (from && k < 1) next = mixFrames(from, next, k);
        clearPack(elapsed, next.yaw);
      }
      drawMask(next, now);
    }
    if (last) drawSparkles(last, now);

    lastFrameAt = now;
    const busy =
      stage === "rise" || stage === "guess" || stage === "turn"
        ? true
        : stage === "shown" && (calm ? elapsed < CALM_MS || (!grabbedTilt && !isLevel(tilt)) : true);
    if (busy || tearRun) wake();
    else lastFrameAt = null;
  }

  function fadePack(opacity: number) {
    packOpacity = opacity;
    pack.style.opacity = String(opacity);
    pack.style.visibility = opacity > 0 ? "visible" : "hidden";
  }

  const hidePack = () => {
    if (packOpacity > 0) fadePack(0);
  };

  /** Fades out what is left of the pack, and settles the shadow under the mask. */
  function clearPack(elapsed: number, yaw: number) {
    const k = easeOut(clamp(elapsed / CATCH_UP_MS));
    fadePack(packFrom * (1 - k));
    drawShade(shadeFrom + (1 - shadeFrom) * k, yaw);
  }

  const resized = new ResizeObserver(() => {
    width = root.clientWidth;
    renderer?.resize(width);
    if (shown >= 0) wake();
  });
  resized.observe(root);

  return {
    show(nextReveal, nextMasks, nextCalm) {
      const arrived = masks.length === 0 && nextMasks.length > 0;
      masks = nextMasks;
      const moved = nextReveal !== reveal;
      reveal = nextReveal;
      calm = nextCalm;
      if (arrived) prepare();
      if (moved) {
        startedAt = performance.now();
        from = last;
        fromMask = shown;
        packFrom = packOpacity;
        shadeFrom = shadeOpacity;
        tilt = LEVEL;
        grabbedTilt = null;
        lastFrameAt = null;
      }
      // It holds still while it's looked into, and once it's torn.
      const rocks = reveal.stage === "waiting" || reveal.stage === "sealed";
      if (moved) rock.style.animationPlayState = rocks ? "running" : "paused";
      if (!rocks) tearRun = null;
      wake();
    },

    grabPack() {
      tearRun = null;
      grabbedTear = swipeFor(tear, pack.clientWidth);
      if (!calm) onTear(tear.progress);
    },

    pullPack(dx) {
      tear = tearAt(grabbedTear + dx, pack.clientWidth, tear.side);
      if (!calm) {
        drawTear();
        onTear(tear.progress);
      }
      return tear.progress >= 1;
    },

    releasePack() {
      if (finishesTear(tear.progress)) return true;
      if (calm) tear = CLOSED_TEAR;
      else if (tear.progress > 0) {
        tearRun = { from: tear.progress, to: 0, startedAt: performance.now(), ms: 420 };
        wake();
      }
      return false;
    },

    openPack() {
      if (calm) {
        onTorn();
        return;
      }
      rock.style.animationPlayState = "paused";
      const left = 1 - tear.progress;
      tearRun = { from: tear.progress, to: 1, startedAt: performance.now(), ms: 700 * left + 80 };
      wake();
    },

    grabMask() {
      grabbedTilt = tilt;
    },

    dragMask(dx, dy) {
      if (!grabbedTilt) return;
      tilt = dragTilt(grabbedTilt, dx, dy, width);
      wake();
    },

    releaseMask() {
      grabbedTilt = null;
      wake();
    },

    nudgeMask(key) {
      const next = nudgeTilt(tilt, key);
      if (!next) return false;
      tilt = next;
      wake();
      return true;
    },

    dispose() {
      disposed = true;
      cancelAnimationFrame(request);
      resized.disconnect();
      dropRelief();
    },
  };
}
