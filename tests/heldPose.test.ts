import { describe, expect, it } from "vitest";
import { FIZZLE_MS, SHIMMER_END_MS, fizzleAt, heldPose } from "../app/lib/heldPose";
import { LEVEL, dragTilt, limitTurn } from "../app/lib/revealMotion";

const at = (ms: number, over: Partial<Parameters<typeof heldPose>[0]> = {}) =>
  heldPose({ swayMs: ms, shimmerMs: ms, tilt: LEVEL, calm: false, ...over });
const times = Array.from({ length: 1500 }, (_, i) => i * 20);

describe("heldPose", () => {
  it("starts face on, like the still picture it takes over from", () => {
    const { yaw, pitch, zoom, flood, flash } = at(0);
    expect([yaw, pitch, zoom, flood, flash].map((v) => v + 0)).toEqual([0, 0, 1, 1, 0]);
  });

  it("sends one band of light across, and no more", () => {
    const flashes = times.map((ms) => at(ms).flash);
    flashes.slice(1).forEach((flash, i) => expect(flash).toBeGreaterThanOrEqual(flashes[i]));
    expect(at(SHIMMER_END_MS / 2).flash).toBeGreaterThan(0);
    // At 1 the band is past the edge of the mask.
    expect(at(SHIMMER_END_MS).flash).toBe(1);
    expect(at(60_000).flash).toBe(1);
  });

  it("shimmers again for a new mask or color without starting the sway over", () => {
    const before = at(5000);
    const after = at(5000, { shimmerMs: 0 });
    expect(after).toEqual({ ...before, flash: 0 });
  });

  it("sways by itself, and no further than a mask may turn", () => {
    const far = dragTilt(LEVEL, 5000, 5000, 300);
    const most = limitTurn({ yaw: 1, pitch: 1 }, far);
    expect(new Set(times.map((ms) => at(ms).yaw)).size).toBeGreaterThan(100);
    times.forEach((ms) => {
      const { yaw, pitch } = at(ms, { tilt: far });
      expect(yaw).toBeLessThanOrEqual(most.yaw + 1e-9);
      expect(pitch).toBeLessThanOrEqual(most.pitch + 1e-9);
    });
  });

  it("moves only with the player when they prefer reduced motion", () => {
    times.forEach((ms) => {
      const { yaw, pitch, flash } = at(ms, { calm: true });
      expect([yaw, pitch, flash].map((v) => v + 0)).toEqual([0, 0, 0]);
    });
    expect(at(1000, { calm: true, tilt: dragTilt(LEVEL, 60, 0, 300) }).yaw).toBeGreaterThan(0.2);
  });
});

describe("fizzleAt", () => {
  it("leaves a mask alone until it starts, and nothing of it at the end", () => {
    expect(fizzleAt(null, false)).toEqual({ gone: 0, opacity: 1 });
    expect(fizzleAt(0, false)).toEqual({ gone: 0, opacity: 1 });
    expect(fizzleAt(FIZZLE_MS, false).gone).toBe(1);
    expect(fizzleAt(FIZZLE_MS * 9, false).gone).toBe(1);
  });

  it("only ever takes more of it away", () => {
    const gone = times.map((ms) => fizzleAt(ms, false).gone);
    gone.slice(1).forEach((k, i) => expect(k).toBeGreaterThanOrEqual(gone[i]));
  });

  it("fades with reduced motion, and never comes apart", () => {
    times.forEach((ms) => expect(fizzleAt(ms, true).gone).toBe(0));
    expect(fizzleAt(0, true).opacity).toBe(1);
    expect(fizzleAt(FIZZLE_MS, true).opacity).toBe(0);
  });
});
