import type { RevealStage } from "./packReveal";

// Where the mask and the pack are at each moment of a reveal.
// Angles are in radians, lengths in shares of the mask's box.

export interface Turn {
  /** Sideways: positive shows more of the mask's left. */
  yaw: number;
  /** Up and down: positive shows more of its top. */
  pitch: number;
}

export interface MaskPose extends Turn {
  zoom: number;
  /** How far color has risen from the chin, 0 to 1. */
  flood: number;
  /** How far the settling band of light has crossed, 0 to 1. */
  flash: number;
}

/** Everything that places the mask at one moment. */
export interface MaskFrame extends MaskPose {
  /** Down is positive. */
  y: number;
  scale: number;
  /** Degrees. */
  roll: number;
  opacity: number;
}

export const clamp = (x: number, low = 0, high = 1) => Math.min(Math.max(x, low), high);
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

/** When in the turn the band of light starts across. The color is nearly at the top by then. */
export const FLASH_FROM = 0.62;

/** How the mask holds itself, before the player's own tilt. */
export function maskPose(
  stage: RevealStage,
  elapsedMs: number,
  durationMs: number | null,
  calm: boolean,
): MaskPose {
  const k = durationMs ? clamp(elapsedMs / durationMs) : 0;
  switch (stage) {
    case "rise":
      return { yaw: -0.5, pitch: 0.12, zoom: 0.96, flood: 0, flash: 0 };
    case "guess":
      return { yaw: -0.5 + 0.06 * smooth(k), pitch: 0.12 - 0.02 * k, zoom: 0.96, flood: 0, flash: 0 };
    case "turn": {
      const e = smooth(k);
      return {
        yaw: k === 1 ? 0 : -0.44 * (1 - e) + 0.1 * Math.sin(Math.PI * k) * k,
        pitch: 0.1 * (1 - e),
        zoom: 0.96 + 0.04 * e,
        flood: smooth(clamp((k - 0.12) / 0.72)),
        flash: clamp((k - FLASH_FROM) / (1 - FLASH_FROM)),
      };
    }
    default: {
      const seconds = Math.max(elapsedMs, 0) / 1000;
      const amount = calm ? 0 : clamp(seconds / 2);
      return {
        yaw: amount * 0.27 * Math.sin(seconds * 0.85),
        pitch: amount * (0.07 * Math.sin(seconds * 0.6 + 0.4) - 0.027),
        zoom: 1,
        flood: 1,
        flash: 0,
      };
    }
  }
}

export function mixFrames(a: MaskFrame, b: MaskFrame, k: number): MaskFrame {
  const at = (key: keyof MaskFrame) => a[key] + (b[key] - a[key]) * k;
  return {
    yaw: at("yaw"),
    pitch: at("pitch"),
    zoom: at("zoom"),
    flood: at("flood"),
    // Not blended: the band of light would run backward.
    flash: b.flash,
    y: at("y"),
    scale: at("scale"),
    roll: at("roll"),
    opacity: at("opacity"),
  };
}

/** How long the mask takes to get into place after a tap cuts a stage short. */
export const CATCH_UP_MS = 250;

/**
 * Brings the mask into its turn from wherever a tap found it. If the one before was still on
 * its way out (`leaving`), that fades first, so its color never mixes into the dark shape.
 */
export function joinTurn(
  from: MaskFrame,
  turn: MaskFrame,
  elapsedMs: number,
  fromOther: boolean,
): { frame: MaskFrame; leaving: boolean } {
  const k = clamp(elapsedMs / CATCH_UP_MS);
  if (!fromOther) {
    return { frame: { ...mixFrames(from, turn, easeOut(k)), flood: turn.flood }, leaving: false };
  }
  const gone = clamp(k / 0.4);
  return gone < 1
    ? { frame: { ...from, opacity: from.opacity * (1 - gone) }, leaving: true }
    : { frame: { ...turn, opacity: (k - 0.4) / 0.6 }, leaving: false };
}

export interface RisePose {
  mask: {
    /** Down is positive. */
    y: number;
    scale: number;
    /** Degrees. */
    roll: number;
    opacity: number;
    /** The box still holds the mask before this one, on its way out. */
    leaving: boolean;
  };
  pack: {
    /** Down is positive, in shares of the pack's height. */
    y: number;
    roll: number;
    opacity: number;
    /** How far the torn top has flown, 0 to 1. */
    top: number;
    /** Light from inside: up into the air, and along the opening. */
    beam: number;
    slit: number;
  };
  shade: number;
}

/** A mask coming up out of the pack, then forward as the pack drops away. */
export function risePose(k: number, second: boolean): RisePose {
  // The next mask waits for the last to clear, and for the open pack to come back up.
  const clear = second ? clamp(k / 0.2) : 1;
  const arrive = second ? easeOut(clamp(k / 0.36)) : 1;
  const up = second ? smooth(clamp((k - 0.28) / 0.36)) : smooth(clamp((k - 0.1) / 0.44));
  const out = second ? smooth(clamp((k - 0.6) / 0.4)) : smooth(clamp((k - 0.56) / 0.44));
  const dim = second ? smooth(clamp((k - 0.5) / 0.25)) : smooth(clamp((k - 0.45) / 0.25));
  const dropped = smooth(clamp((out - 0.15) / 0.7));

  return {
    mask:
      clear < 1
        ? { y: -0.08 * smooth(clear), scale: 1, roll: 0, opacity: 1 - smooth(clear), leaving: true }
        : {
            // Clear of the pack, but still on the screen of a small phone.
            y: -0.42 * up * (1 - out),
            scale: 0.52 + 0.48 * out,
            roll: -5 * Math.sin(Math.PI * up),
            opacity: 1,
            leaving: false,
          },
    pack: {
      y: 0.9 * (1 - arrive) + 0.04 * up + 0.62 * out,
      roll: 4 * out,
      opacity: (second ? smooth(clamp(k / 0.16)) : 1) * (1 - dropped),
      top: second ? 1 : easeOut(clamp(k / 0.34)),
      beam: 1 - dim,
      slit: 1 - dim,
    },
    shade: second && clear < 1 ? 1 - clear : out,
  };
}

/** With reduced motion, what was there fades out and the mask fades in. */
export const CALM_MS = 750;

export function calmPose(elapsedMs: number): { opacity: number; leaving: boolean } {
  const out = clamp(elapsedMs / 300);
  return out < 1
    ? { opacity: 1 - out, leaving: true }
    : { opacity: clamp((elapsedMs - 300) / (CALM_MS - 300)), leaving: false };
}

/** How far the player has pushed the mask over, and how fast it's swinging back. */
export interface Tilt extends Turn {
  yawSpeed: number;
  pitchSpeed: number;
}

export const LEVEL: Tilt = { yaw: 0, pitch: 0, yawSpeed: 0, pitchSpeed: 0 };

const held = (yaw: number, pitch: number): Tilt => ({
  yaw: clamp(yaw, -1.2, 1.2),
  pitch: clamp(pitch, -0.6, 0.6),
  yawSpeed: 0,
  pitchSpeed: 0,
});

/** The tilt after a drag of `dx` and `dy` pixels that began at `start`. */
export function dragTilt(start: Tilt, dx: number, dy: number, width: number): Tilt {
  return width > 0 ? held(start.yaw + (dx / width) * 2.6, start.pitch + (dy / width) * 1.8) : start;
}

const NUDGES: Record<string, [number, number]> = {
  ArrowLeft: [-0.3, 0],
  ArrowRight: [0.3, 0],
  ArrowUp: [0, -0.25],
  ArrowDown: [0, 0.25],
};

/** The tilt after an arrow key, or null for any other key. */
export function nudgeTilt(tilt: Tilt, key: string): Tilt | null {
  const nudge = NUDGES[key];
  return nudge ? held(tilt.yaw + nudge[0], tilt.pitch + nudge[1]) : null;
}

export function isLevel(tilt: Tilt): boolean {
  return tilt.yaw === 0 && tilt.pitch === 0 && tilt.yawSpeed === 0 && tilt.pitchSpeed === 0;
}

// The swing is worked out in small steps of time, so it looks the same at any frame rate.
const FRAME_MS = 1000 / 60;
const STEP_MS = FRAME_MS / 4;
const LONGEST_MS = 100;
const STILL = 0.0005;

/** Swings the mask back, like something with weight. */
export function settleTilt(tilt: Tilt, dtMs: number): Tilt {
  let { yaw, pitch, yawSpeed, pitchSpeed } = tilt;
  const time = clamp(dtMs, 0, LONGEST_MS);
  const steps = Math.ceil(time / STEP_MS);
  const step = time / (steps || 1) / FRAME_MS;
  for (let i = 0; i < steps; i += 1) {
    yawSpeed += (-yaw * 0.01 - yawSpeed * 0.13) * step;
    pitchSpeed += (-pitch * 0.01 - pitchSpeed * 0.13) * step;
    yaw += yawSpeed * step;
    pitch += pitchSpeed * step;
  }
  const still = [yaw, pitch, yawSpeed, pitchSpeed].every((value) => Math.abs(value) < STILL);
  return still ? LEVEL : { yaw, pitch, yawSpeed, pitchSpeed };
}

/** As far as a mask may turn: any further and it would show that it's hollow. */
const MOST: Turn = { yaw: 0.52, pitch: 0.34 };

const soften = (value: number, most: number) => most * Math.tanh(value / most);

/** The angle to draw. It gets heavier toward the limit, and never passes it. */
export function limitTurn(pose: Turn, tilt: Turn): Turn {
  const own = clamp(1 - Math.abs(tilt.yaw) * 1.5);
  return {
    yaw: soften(pose.yaw * own + tilt.yaw, MOST.yaw),
    pitch: soften(pose.pitch * own + tilt.pitch, MOST.pitch),
  };
}
