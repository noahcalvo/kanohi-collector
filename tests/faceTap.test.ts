import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroImage } from "../app/components/HeroImage";
import { CALM_TAP, FACE_TAPS, faceFrames, type FaceTap } from "../app/lib/faceTap";
import { CAST } from "../lib/company/cast";

const everyone = CAST.map(({ id }) => [id, FACE_TAPS[id]] as const);
const all: (readonly [string, FaceTap])[] = [...everyone, ["reduced motion", CALM_TAP]];

/** When the light is brighter than just before and after it. A light that's held counts once. */
function flashes({ light }: FaceTap): number[] {
  const steps = light.filter(([, level], i) => i === 0 || level !== light[i - 1][1]);
  return steps
    .filter(([, level], i) => level > (steps[i - 1]?.[1] ?? level) && level > (steps[i + 1]?.[1] ?? level))
    .map(([at]) => at);
}

describe("a tap on a face", () => {
  it("has an answer from everyone, and no two are the same", () => {
    everyone.forEach(([, tap]) => expect(tap).toBeDefined());
    expect(new Set(everyone.map(([, tap]) => JSON.stringify(tap))).size).toBe(CAST.length);
  });

  it.each(all)("%s: is short, and ends where it began", (_, { ms, light, head = [], wink }) => {
    expect(ms).toBeGreaterThanOrEqual(400);
    expect(ms).toBeLessThanOrEqual(1800);
    expect([light[0].slice(0, 2), light.at(-1)!.slice(0, 2)]).toEqual([[0, 1], [ms, 1]]);
    if (head.length) expect([head[0], head.at(-1)!.slice(0, 2)]).toEqual([[0, {}], [ms, {}]]);
    [light, head].forEach((steps) =>
      steps.forEach(([at], i) => i > 0 && expect(at).toBeGreaterThan(steps[i - 1][0])),
    );
    if (wink) expect(0 < wink[0] && wink[0] < wink[1] && wink[1] < ms).toBe(true);
  });

  it.each(all)("%s: gets visibly brighter than the eyes always are", (_, { light }) => {
    const levels = light.map(([, level]) => level);
    expect(Math.max(...levels)).toBeGreaterThanOrEqual(1.5);
    expect(Math.max(...levels)).toBeLessThanOrEqual(2);
    expect(Math.min(...levels)).toBeGreaterThanOrEqual(0);
  });

  it.each(all)("%s: never flashes more than three times a second, tapped over and over", (_, tap) => {
    const times = [0, 1, 2, 3].flatMap((n) => flashes(tap).map((at) => at + n * tap.ms));
    expect(times.length).toBeGreaterThan(0);
    times.forEach((from) =>
      expect(times.filter((at) => at >= from && at <= from + 1000).length).toBeLessThanOrEqual(3),
    );
  });

  it.each(everyone)("%s: moves a little, to one side, and straight back", (_, { head = [] }) => {
    (["x", "y", "turn"] as const).forEach((way) => {
      const places = [0, ...head.map(([, pose]) => pose[way] ?? 0)];
      expect(Math.max(...places.map(Math.abs))).toBeLessThanOrEqual(way === "turn" ? 7 : 3);
      // Past where it began would be a bounce.
      expect(Math.min(...places) * Math.max(...places)).toBeCloseTo(0);
    });
  });
});

describe("the frames of it", () => {
  it.each(everyone)("%s: starts and ends with the picture as it is", (id) => {
    const { eyes, flash, head } = faceFrames(id, false);
    [eyes[0], eyes.at(-1)].forEach((frame) => expect(frame).toMatchObject({ opacity: 1 }));
    [flash[0], flash.at(-1)].forEach((frame) => expect(frame).toMatchObject({ opacity: 0 }));
    [eyes, flash, head ?? [{ offset: 0 }, { offset: 1 }]].forEach((frames) => {
      expect(frames[0].offset).toBe(0);
      expect(frames.at(-1)!.offset).toBe(1);
    });
    if (head) expect(head.at(-1)!.transform).toBe(head[0].transform);
  });

  it("only brings the light up once and gently with reduced motion, whoever it is", () => {
    everyone.forEach(([id]) => {
      const frames = faceFrames(id, true);
      expect(frames).toEqual(faceFrames("you", true));
      expect([frames.head, frames.wink]).toEqual([null, null]);
      frames.eyes.forEach((frame) => expect(frame.opacity).toBe(1));
    });
    expect(flashes(CALM_TAP)).toHaveLength(1);
    CALM_TAP.light.slice(1).forEach(([at], i) => expect(at - CALM_TAP.light[i][0]).toBeGreaterThanOrEqual(400));
  });
});

describe("the brighter light", () => {
  const head = (answers: boolean) =>
    renderToStaticMarkup(
      createElement(HeroImage, { maskId: "1", alt: "", color: "red", showBaseHead: true, answers }),
    );
  it("is out of sight until a tap, and only on a face that answers one", () => {
    expect(head(false)).not.toContain("eye-flash");
    expect(head(true).match(/data-part="eye-flash"[^>]*opacity:0/g)).toHaveLength(1);
  });
});
