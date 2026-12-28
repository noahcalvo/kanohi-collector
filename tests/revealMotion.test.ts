import { describe, expect, it } from "vitest";
import {
  CALM_MS,
  CATCH_UP_MS,
  LEVEL,
  calmPose,
  dragTilt,
  isLevel,
  joinTurn,
  limitTurn,
  maskPose,
  mixFrames,
  nudgeTilt,
  risePose,
  settleTilt,
  type MaskFrame,
  type Tilt,
} from "../app/lib/revealMotion";

const DEGREES = 180 / Math.PI;
const WIDTH = 330;

describe("limitTurn", () => {
  it("never shows more than about 30 degrees sideways or 20 up and down", () => {
    [-5000, -200, 200, 5000].forEach((far) => {
      const tilt = dragTilt(LEVEL, far, far, WIDTH);
      const { yaw, pitch } = limitTurn({ yaw: 0.27, pitch: 0.07 }, tilt);
      expect(Math.abs(yaw * DEGREES)).toBeLessThan(30);
      expect(Math.abs(pitch * DEGREES)).toBeLessThan(20);
    });
  });

  it("gets heavier near the limit", () => {
    const yawAt = (dx: number) => limitTurn({ yaw: 0, pitch: 0 }, dragTilt(LEVEL, dx, 0, WIDTH)).yaw;
    expect(yawAt(40) - yawAt(0)).toBeGreaterThan(2 * (yawAt(120) - yawAt(80)));
  });

  it("stops the sway while the player holds the mask over", () => {
    const held = dragTilt(LEVEL, WIDTH / 2, 0, WIDTH);
    expect(limitTurn({ yaw: 0.2, pitch: 0 }, held)).toEqual(limitTurn({ yaw: 0, pitch: 0 }, held));
  });
});

describe("maskPose", () => {
  const pose = (stage: "rise" | "guess" | "turn" | "shown", ms: number, calm = false) =>
    maskPose(stage, ms, { rise: 2300, guess: 750, turn: 1700, shown: null }[stage], calm);

  it("starts each stage where the one before it ended", () => {
    const pairs = [
      [pose("rise", 2300), pose("guess", 0)],
      [pose("guess", 750), pose("turn", 0)],
      [pose("turn", 1700), pose("shown", 0)],
    ];
    pairs.forEach(([end, start]) => {
      expect(start.yaw).toBeCloseTo(end.yaw, 5);
      expect(start.pitch).toBeCloseTo(end.pitch, 5);
      expect(start.zoom).toBeCloseTo(end.zoom, 5);
    });
  });

  it("stays dark until it turns, and ends facing the player in full color", () => {
    expect(pose("rise", 2000).flood).toBe(0);
    expect(pose("guess", 700).flood).toBe(0);
    expect(pose("turn", 900).flood).toBeGreaterThan(0.2);
    const end = pose("turn", 1700);
    expect(end.flood).toBe(1);
    expect(Math.abs(end.yaw)).toBeLessThan(1e-9);
    expect(end.zoom).toBe(1);
  });

  it("sways slowly once shown, unless motion is reduced", () => {
    expect(pose("shown", 2000).yaw).not.toBe(0);
    expect(pose("shown", 2000, true)).toMatchObject({ yaw: 0, pitch: 0 });
  });

  it("stays at its end when a stage runs late, as in a hidden tab", () => {
    expect(pose("turn", 60_000)).toEqual(pose("turn", 1700));
    expect(pose("turn", -5)).toEqual(pose("turn", 0));
  });
});

describe("risePose", () => {
  it.each([false, true])("ends with the mask in place and the pack gone (second: %s)", (second) => {
    const { mask, pack, shade } = risePose(1, second);
    expect(mask).toMatchObject({ y: -0, scale: 1, opacity: 1 });
    expect(pack.opacity).toBe(0);
    expect(shade).toBe(1);
  });

  it("starts the first mask hidden inside the pack where it was torn", () => {
    const { mask, pack } = risePose(0, false);
    expect(mask.scale).toBeLessThan(0.6);
    expect(pack).toMatchObject({ y: 0, roll: 0, opacity: 1, top: 0 });
  });

  it("clears the last mask away before the next one comes out of the open pack", () => {
    expect(risePose(0, true).mask).toMatchObject({ leaving: true, opacity: 1, scale: 1 });
    expect(risePose(0, true).pack).toMatchObject({ opacity: 0, top: 1 });
    expect(risePose(0.19, true).mask.opacity).toBeLessThan(0.1);
    expect(risePose(0.3, true).mask.leaving).toBe(false);
  });
});

describe("calmPose", () => {
  it("fades out what was there, then fades the mask in", () => {
    expect(calmPose(0)).toEqual({ opacity: 1, leaving: true });
    expect(calmPose(299).opacity).toBeLessThan(0.01);
    expect(calmPose(300)).toEqual({ opacity: 0, leaving: false });
    expect(calmPose(CALM_MS)).toEqual({ opacity: 1, leaving: false });
  });
});

describe("the tilt", () => {
  const swingBack = (stepMs: number, forMs: number) => {
    let tilt: Tilt = dragTilt(LEVEL, WIDTH / 3, WIDTH / 4, WIDTH);
    const frames = Math.round(forMs / stepMs);
    for (let i = 0; i < frames; i += 1) tilt = settleTilt(tilt, stepMs);
    return tilt;
  };

  it.each([90, 120, 144])("swings back at the same speed at 60 and %d frames a second", (rate) => {
    const start = dragTilt(LEVEL, WIDTH / 3, 0, WIDTH).yaw;
    [500, 1000, 1500].forEach((ms) => {
      const difference = swingBack(1000 / 60, ms).yaw - swingBack(1000 / rate, ms).yaw;
      expect(Math.abs(difference) / start).toBeLessThan(0.02);
    });
  });

  it("comes to rest", () => {
    expect(isLevel(swingBack(1000 / 60, 200))).toBe(false);
    expect(swingBack(1000 / 60, 4000)).toEqual(LEVEL);
  });

  it("doesn't fly off after a long pause between frames", () => {
    const tilt = settleTilt(dragTilt(LEVEL, WIDTH / 3, 0, WIDTH), 30_000);
    expect(Math.abs(tilt.yaw)).toBeLessThan(1);
  });

  it("follows the arrow keys and leaves other keys alone", () => {
    expect(nudgeTilt(LEVEL, "ArrowRight")!.yaw).toBeGreaterThan(0);
    expect(nudgeTilt(LEVEL, "ArrowLeft")!.yaw).toBeLessThan(0);
    expect(nudgeTilt(LEVEL, "ArrowDown")!.pitch).toBeGreaterThan(0);
    expect(nudgeTilt(LEVEL, "ArrowUp")!.pitch).toBeLessThan(0);
    expect(nudgeTilt(LEVEL, "a")).toBeNull();
  });
});

describe("joinTurn", () => {
  const place = { y: 0, scale: 1, roll: 0, opacity: 1 };
  const turnAt = (ms: number): MaskFrame => ({ ...maskPose("turn", ms, 1700, false), ...place });
  const rising: MaskFrame = {
    ...maskPose("rise", 900, 2300, false),
    y: -0.3,
    scale: 0.52,
    roll: -4,
    opacity: 1,
  };

  it("carries on from where the tap found the shape, and is soon in its turn", () => {
    expect(joinTurn(rising, turnAt(0), 0, false).frame).toMatchObject({ y: -0.3, scale: 0.52 });
    expect(joinTurn(rising, turnAt(CATCH_UP_MS), CATCH_UP_MS, false)).toEqual({
      frame: turnAt(CATCH_UP_MS),
      leaving: false,
    });
  });

  it("never gives the color away early, even from under a mask that was leaving", () => {
    const colored: MaskFrame = { ...maskPose("shown", 5000, null, false), ...place, opacity: 0.6 };
    for (let ms = 0; ms <= CATCH_UP_MS; ms += 10) {
      const turn = turnAt(ms);
      expect(joinTurn(rising, turn, ms, false).frame.flood).toBe(turn.flood);
      const { frame, leaving } = joinTurn(colored, turn, ms, true);
      // Either the old mask in its own color, or the new one no further than its turn.
      expect(frame.flood).toBe(leaving ? 1 : turn.flood);
    }
  });

  it("never runs the band of light backward", () => {
    const before = { ...turnAt(1690), flash: 0.98 };
    const settled = { ...turnAt(1700), flash: 0 };
    expect(mixFrames(before, settled, 0.3).flash).toBe(0);
  });

  it("fades the mask before out, then the new shape in", () => {
    const colored: MaskFrame = { ...maskPose("shown", 5000, null, false), ...place, opacity: 0.6 };
    const at = (ms: number) => joinTurn(colored, turnAt(ms), ms, true);
    expect(at(0)).toMatchObject({ leaving: true, frame: { opacity: 0.6 } });
    expect(at(90).frame.opacity).toBeLessThan(0.1);
    expect(at(110).leaving).toBe(false);
    expect(at(110).frame.opacity).toBeLessThan(0.1);
    expect(at(CATCH_UP_MS).frame.opacity).toBe(1);
  });
});
