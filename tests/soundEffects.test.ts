import { beforeAll, describe, expect, it, vi } from "vitest";
import { createEffects, type SoundName } from "../app/lib/sound/effects";
import { tearMix } from "../app/lib/sound/tear";
import { FakeNode, FakeParam, fakeAudio } from "./fakeAudio";

// Every effect on a stand-in for the browser's audio, which writes down what it's asked to do.

function setup() {
  const audio = fakeAudio();
  return { ...audio, effects: createEffects(audio.context as unknown as BaseAudioContext, () => 0.5) };
}

const SOUNDS: SoundName[] = [
  "snap", "tearOff", "rise", "flood", "newCommon", "newRare", "mythic", "duplicate", "newColor",
  "protodermis", "levelUp", "packReady", "found", "packLeaves", "packArrives", "mist", "eyes", "ally",
  "wave", "typeKey", "blip", "bloop", "named",
  "shelved", "fullShelf",
];

/** The ones that play notes. The others are noises, or slide. */
const MUSICAL: SoundName[] = [
  "rise", "flood", "newCommon", "newRare", "mythic", "duplicate", "newColor", "levelUp",
  "packReady", "found", "eyes", "ally", "blip", "bloop", "named",
  "shelved", "fullShelf",
];
const D_DORIAN = ["D", "E", "F", "G", "A", "B", "C"];
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

beforeAll(() => {
  vi.stubGlobal("AudioParam", FakeParam);
});

describe("every effect", () => {
  it.each(SOUNDS)("%s starts when asked, is heard, and ends by itself", (name) => {
    const { effects, oscillators, noises, reaches } = setup();
    effects.play(name, { delay: 2 });
    const sources = [...oscillators, ...noises];
    expect(sources.length).toBeGreaterThan(0);
    expect(Math.min(...sources.map((source) => source.startsAt!))).toBeCloseTo(12, 1);
    sources.forEach((source) => {
      expect(source.stopsAt).toBeGreaterThan(source.startsAt!);
      expect(source.stopsAt).toBeLessThan(12 + 7);
      expect(reaches(source)).toBe(true);
    });
  });

  it.each(MUSICAL)("%s is in the scale of the island music", (name) => {
    const { effects, oscillators } = setup();
    effects.play(name);
    effects.play(name, { progress: 1 });
    const pitches = oscillators
      .map(({ frequency }) => 69 + 12 * Math.log2(frequency.value / 440))
      // Overtones and drums fall between the notes.
      .filter((pitch) => Math.abs(pitch - Math.round(pitch)) < 0.001)
      .map((pitch) => NAMES[Math.round(pitch) % 12]);
    expect(pitches.length).toBeGreaterThan(0);
    pitches.forEach((pitch) => expect(D_DORIAN).toContain(pitch));
  });

  it("goes on with a filling bar as high as it had got", () => {
    const lowest = (progress: number) => {
      const { effects, oscillators } = setup();
      effects.play("protodermis", { progress });
      return Math.min(...oscillators.map(({ frequency }) => frequency.value));
    };
    expect(lowest(0.5)).toBeGreaterThan(lowest(0) * 1.2);
  });

  it("goes up from the first mask on the shelf to the last", () => {
    const lowest = (progress: number) => {
      const { effects, oscillators } = setup();
      effects.play("shelved", { progress });
      return Math.min(...oscillators.map(({ frequency }) => frequency.value));
    };
    const heights = Array.from({ length: 12 }, (_, i) => lowest(i / 11));
    heights.slice(1).forEach((height, i) => expect(height).toBeGreaterThan(heights[i]));
  });

  it("is cut off by stopAll, and the next one is heard", () => {
    const { effects, oscillators, reaches } = setup();
    effects.play("mythic");
    const before = [...oscillators];
    effects.stopAll();
    expect(before.some((node) => reaches(node))).toBe(false);
    effects.play("newCommon");
    expect(oscillators.slice(before.length).every((node) => reaches(node))).toBe(true);
  });
});

describe("tearing", () => {
  /** Tears to each place in turn, 16 ms apart. */
  function tear(...places: number[]) {
    const all = setup();
    const go = (progress: number, ms = 16) => {
      all.context.currentTime += ms / 1000;
      all.effects.tearTo(progress);
    };
    places.forEach((progress) => go(progress));
    return { ...all, go };
  }

  /** A tear is made of a few noises that start as one. This is how often it started. */
  const starts = (noises: FakeNode[]) => new Set(noises.map(({ startsAt }) => startsAt)).size;

  it("is one sound from start to end, and stops soon after", () => {
    const { noises, context, reaches } = tear(0, 0.1, 0.2, 0.35, 0.5, 0.7, 1);
    expect(starts(noises)).toBe(1);
    noises.forEach((noise) => {
      expect(noise.stopsAt).toBeCloseTo(context.currentTime + 0.8);
      expect(reaches(noise)).toBe(true);
    });
  });

  it("is silent when a finger only takes hold, and while the pack closes", () => {
    expect(tear(0, 0, 0).noises).toHaveLength(0);
    // Taking hold of the next pack, after one that was torn all the way.
    const { noises, go } = tear(0, 0.5, 1);
    go(0, 5000);
    go(0);
    expect(starts(noises)).toBe(1);
  });

  it("goes on quietly after a rest, however far it was torn", () => {
    const { noises, go } = tear(0, 0.3, 0.6);
    const before = [...noises];
    go(0.61, 3000);
    expect(starts(noises)).toBe(2);
    /** The level that falls silent when the finger rests, at its loudest. */
    const loudest = (node: FakeNode): number => {
      const values = node.gain.set.map(({ value }) => value);
      return Math.max(
        values[values.length - 1] === 0 ? Math.max(...values) : 0,
        ...node.to.map((next) => (next instanceof FakeNode ? loudest(next) : 0)),
      );
    };
    const after = loudest(noises[noises.length - 1]);
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(loudest(before[0]) / 1.5);
  });

  it("starts as paper and ends as one smooth stroke", () => {
    expect(tearMix(0).stroke).toBe(0);
    expect(tearMix(0).paper).toBeGreaterThan(0);
    expect(tearMix(1).paper).toBeCloseTo(0);
    expect(tearMix(1).stroke).toBeGreaterThan(0);
  });
});
