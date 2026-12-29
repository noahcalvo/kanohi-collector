import { beforeAll, describe, expect, it, vi } from "vitest";
import { createIsland } from "../app/lib/ambient/island";
import { FakeNode, FakeParam, fakeAudio } from "./fakeAudio";

beforeAll(() => {
  vi.stubGlobal("AudioParam", FakeParam);
  vi.useFakeTimers();
});

function start(gently: boolean) {
  const audio = fakeAudio();
  const island = createIsland(audio.context as unknown as BaseAudioContext, () => 0.5);
  island.play({ gently });
  island.pause();
  const now = audio.context.currentTime;
  /** Closed now, and open a while later. Notes start a little after the island does. */
  const isGate = (node: FakeNode) =>
    node.gain.set.some(({ value, time }) => value === 0 && time === now) &&
    node.gain.set.some(({ value, time }) => value === 1 && time > now + 10);
  const heard = (node: FakeNode) => audio.reaches(node, (next) => !isGate(next));
  return { ...audio, heard };
}

describe("how the island starts", () => {
  it("lets the ocean go first on the beach, and the instruments join later", () => {
    const { noises, oscillators, heard, reaches } = start(true);
    // The distant surf, the wind, and both parts of the first wave.
    expect(noises.length).toBeGreaterThanOrEqual(4);
    expect(noises.filter(heard).length).toBeGreaterThanOrEqual(4);
    const instruments = oscillators.filter((node) => reaches(node));
    expect(instruments.length).toBeGreaterThan(0);
    expect(instruments.some(heard)).toBe(false);
  });

  it("plays everything at once anywhere else", () => {
    const { oscillators, heard, reaches } = start(false);
    const instruments = oscillators.filter((node) => reaches(node));
    expect(instruments.length).toBeGreaterThan(0);
    expect(instruments.every(heard)).toBe(true);
  });
});
