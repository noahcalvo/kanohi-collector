import { describe, expect, it } from "vitest";
import {
  BARE,
  REST,
  WORN,
  equipFrame,
  isOnHead,
  snapAt,
  untilSnap,
  type EquipRun,
} from "../app/lib/equipMotion";

const START = 5000;
const RAISED_AT = START + 750;

const run = (over: Partial<EquipRun> = {}): EquipRun => ({
  startedAt: START,
  answer: null,
  leaveAt: null,
  wasOn: false,
  calm: false,
  ...over,
});
const saved = (at: number, over: Partial<EquipRun> = {}) =>
  run({ answer: { at, saved: true }, ...over });
const failed = (at: number, over: Partial<EquipRun> = {}) =>
  run({ answer: { at, saved: false }, ...over });

/** Every 4 ms from the press until well after everything has ended. */
const frames = (r: EquipRun, from = START, to = START + 12_000) =>
  Array.from({ length: (to - from) / 4 }, (_, i) => ({
    now: from + i * 4,
    ...equipFrame(r, from + i * 4),
  }));

describe("raising the mask", () => {
  it("starts from the mask on its own", () => {
    expect(equipFrame(run(), START).pose).toEqual(REST);
  });

  it("ends with the mask lifted off the head behind it", () => {
    const { pose, moving, snapped } = equipFrame(run(), RAISED_AT);
    expect(pose.scale).toBeCloseTo(1.13);
    expect(pose.maskY).toBeCloseTo(-0.05);
    expect(pose.head).toBe(1);
    expect(pose.headY).toBeCloseTo(0);
    expect(pose.eyes).toBe(0);
    expect(moving).toBe(false);
    expect(snapped).toBe(false);
  });

  it("holds there, drawing nothing, until the server answers", () => {
    const later = equipFrame(run(), RAISED_AT + 60_000);
    expect(later).toEqual(equipFrame(run(), RAISED_AT));
    expect(later.over).toBe(false);
  });

  it("copes with a first frame stamped before the press", () => {
    expect(equipFrame(run(), START - 10).pose).toEqual(REST);
  });
});

describe("the snap", () => {
  it("waits for both the raise and the answer", () => {
    expect(snapAt(run())).toBeNull();
    expect(snapAt(failed(START + 100))).toBeNull();
    expect(snapAt(saved(START + 100))).toBe(RAISED_AT + 300);
    expect(snapAt(saved(RAISED_AT + 4000))).toBe(RAISED_AT + 4300);
  });

  it("finishes the raise when the answer comes early", () => {
    expect(equipFrame(saved(START + 100), START + 400)).toEqual(equipFrame(run(), START + 400));
  });

  it("only ever closes: the mask never grows again or goes past shut", () => {
    let last = Infinity;
    frames(saved(START + 100), RAISED_AT).forEach(({ pose }) => {
      expect(pose.scale).toBeLessThanOrEqual(last);
      expect(pose.scale).toBeGreaterThanOrEqual(1);
      last = pose.scale;
    });
    expect(last).toBe(1);
  });

  it("sticks for a beat just short of closed, then shuts at once", () => {
    const r = saved(START + 100);
    const at = snapAt(r)!;
    const catchStart = equipFrame(r, at - 110).pose.scale;
    const catchEnd = equipFrame(r, at).pose.scale;
    expect(catchStart - catchEnd).toBeLessThan(0.005);
    expect(catchEnd).toBeGreaterThan(1.04);
    expect(equipFrame(r, at + 34).pose.scale).toBe(1);
  });

  it("knocks down once and stops dead, with no bounce back", () => {
    const r = saved(START + 100);
    const at = snapAt(r)!;
    const shut = frames(r, at + 34, at + 2000);
    shut.forEach(({ pose }) => {
      expect(pose.maskY).toBeGreaterThanOrEqual(0);
      expect(pose.headY).toBeGreaterThanOrEqual(0);
    });
    expect(shut[0].pose.maskY).toBeGreaterThan(0.01);
    expect(equipFrame(r, at + 120).pose.maskY).toBe(0);
    expect(equipFrame(r, at + 120).pose.headY).toBe(0);
  });

  it("lights the eyes when it shuts, flickers once, and leaves them on", () => {
    const r = saved(START + 100);
    const at = snapAt(r)!;
    const levels = frames(r)
      .map(({ pose }) => pose.eyes)
      .filter((eyes, i, all) => i === 0 || eyes !== all[i - 1]);
    expect(levels).toEqual([0, 1, 0.25, 1]);
    expect(equipFrame(r, at + 20).pose.eyes).toBe(0);
    expect(equipFrame(r, at + 34).pose.eyes).toBe(1);
  });

  it("ends worn, with nothing left to draw", () => {
    const end = equipFrame(saved(START + 100), START + 9000);
    expect(end).toEqual({ pose: WORN, moving: false, snapped: true, over: false });
  });
});

describe("a save that fails", () => {
  it.each([START + 100, RAISED_AT - 1, RAISED_AT + 5000])(
    "never snaps, and lowers the mask again (answered at %i)",
    (at) => {
      const r = failed(at);
      frames(r).forEach(({ pose, snapped }) => {
        expect(snapped).toBe(false);
        expect(pose.eyes).toBe(0);
        expect(pose.band).toBe(0);
        expect(pose.maskY).toBeLessThanOrEqual(0);
      });
      expect(equipFrame(r, at + 1000)).toMatchObject({ pose: REST, moving: false, over: true });
    },
  );

  it("lowers from wherever the mask had got to", () => {
    const at = START + 200;
    expect(equipFrame(failed(at), at).pose).toEqual(equipFrame(run(), at).pose);
  });
});

describe("a mask that was already on the head", () => {
  it("lifts off with its eyes going out, while the head stays", () => {
    expect(equipFrame(run({ wasOn: true }), START).pose).toEqual(WORN);
    frames(run({ wasOn: true })).forEach(({ pose }) => {
      expect(pose.head).toBe(1);
      expect(pose.headY).toBe(0);
    });
    expect(equipFrame(run({ wasOn: true }), RAISED_AT).pose.eyes).toBe(0);
  });

  it("goes back on if the save fails, without a snap", () => {
    const r = failed(START + 300, { wasOn: true });
    expect(frames(r).some(({ snapped }) => snapped)).toBe(false);
    expect(equipFrame(r, START + 3000)).toMatchObject({ pose: WORN, moving: false, over: false });
  });
});

describe("the head leaving", () => {
  const at = RAISED_AT + 1500;
  const r = saved(START + 100, { leaveAt: at });

  it("keeps drawing until it has gone, so nothing has to wake it", () => {
    expect(equipFrame(r, at - 1)).toMatchObject({ pose: WORN, moving: true, over: false });
    expect(equipFrame(r, at + 300)).toMatchObject({ moving: true, over: false });
    expect(equipFrame(r, at + 1000)).toMatchObject({ pose: REST, moving: false, over: true });
  });

  it("puts the eyes out first and leaves the mask alone", () => {
    const half = equipFrame(r, at + 300).pose;
    expect(half.eyes).toBe(0);
    expect(half.head).toBeCloseTo(0.5);
    expect(half.scale).toBe(1);
    expect(half.maskY).toBe(0);
  });

  it("knows whether the mask is on a head", () => {
    expect(isOnHead(run(), START + 9000)).toBe(false);
    expect(isOnHead(failed(START), START + 9000)).toBe(false);
    expect(isOnHead(r, at - 1)).toBe(true);
    expect(isOnHead(r, at)).toBe(false);
    expect(isOnHead(failed(START, { wasOn: true }), START + 9000)).toBe(true);
  });
});

describe("a head that waits for its mask", () => {
  const r = saved(START, { bare: true });
  const at = snapAt(r)!;

  it("starts with the eyes lit and no mask", () => {
    expect(equipFrame(r, START).pose).toEqual(BARE);
    expect(BARE).toMatchObject({ head: 1, headY: 0, eyes: 1, mask: 0 });
  });

  it("keeps the head there while the mask comes to it, and only comes closer", () => {
    let last = BARE;
    frames(r, START, at).forEach(({ pose }) => {
      expect(pose.head).toBe(1);
      expect(pose.mask).toBeGreaterThanOrEqual(last.mask);
      expect(pose.scale).toBeLessThanOrEqual(last.scale);
      last = pose;
    });
    expect(last.mask).toBe(1);
  });

  it("has its eyes out before the mask is on, and lights them at the snap", () => {
    expect(equipFrame(r, START + 300).pose.eyes).toBe(0);
    expect(equipFrame(r, at - 1).pose.eyes).toBe(0);
    expect(equipFrame(r, at + 34).pose.eyes).toBe(1);
    expect(equipFrame(r, START + 9000)).toEqual({
      pose: WORN,
      moving: false,
      snapped: true,
      over: false,
    });
  });

  it("can be started late enough to snap right away", () => {
    [false, true].forEach((calm) => {
      const startedAt = START - untilSnap(calm);
      expect(snapAt(saved(startedAt, { startedAt, bare: true, calm }))).toBe(START);
    });
  });

  it("only fades with reduced motion", () => {
    frames(saved(START, { bare: true, calm: true }), START, START + 3000).forEach(({ pose }) =>
      expect([pose.scale, pose.maskY, pose.headY, pose.band]).toEqual([1, 0, 0, 0]),
    );
  });
});

describe("reduced motion", () => {
  it("fades, and never moves or flashes anything", () => {
    [
      saved(START + 100, { calm: true, leaveAt: START + 3000 }),
      failed(START + 100, { calm: true }),
      saved(START + 100, { calm: true, wasOn: true }),
    ].forEach((r) => {
      let eyes = 0;
      frames(r, START, START + 3000).forEach(({ pose }) => {
        expect([pose.scale, pose.maskY, pose.headY, pose.band]).toEqual([1, 0, 0, 0]);
        if (!r.wasOn) expect(pose.eyes).toBeGreaterThanOrEqual(eyes);
        eyes = pose.eyes;
      });
    });
  });

  it("still waits for the save before the eyes come on", () => {
    const r = saved(START + 2000, { calm: true });
    expect(equipFrame(r, START + 1999)).toMatchObject({ pose: { eyes: 0, head: 1 }, snapped: false });
    expect(equipFrame(r, START + 2400)).toEqual({
      pose: WORN,
      moving: false,
      snapped: true,
      over: false,
    });
  });
});
