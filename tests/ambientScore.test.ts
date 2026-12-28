import { describe, expect, it } from "vitest";
import { createScore, type IslandEvent } from "../app/lib/ambient/score";

/** A small seeded generator, so a failure can be repeated. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const TEN_MINUTES = 600;
const D_DORIAN = new Set([2, 4, 5, 7, 9, 11, 0]);

function ofKind<K extends IslandEvent["kind"]>(events: IslandEvent[], kind: K) {
  return events.filter((e): e is Extract<IslandEvent, { kind: K }> => e.kind === kind);
}

function gaps(times: number[]) {
  return times.slice(1).map((time, i) => time - times[i]);
}

describe.each([1, 2, 3, 4, 5])("the island score, seed %i", (seed) => {
  const events = createScore(seeded(seed)).eventsUntil(TEN_MINUTES);

  it("uses every sound", () => {
    expect(new Set(events.map((e) => e.kind))).toEqual(
      new Set(["wave", "drone", "pluck", "call", "drum"]),
    );
  });

  it("only plays notes from D Dorian", () => {
    const pitches = events.flatMap((e) =>
      e.kind === "drone" ? e.pitches : e.kind === "pluck" || e.kind === "call" ? [e.pitch] : [],
    );
    expect(pitches.filter((p) => !D_DORIAN.has(p % 12))).toEqual([]);
  });

  it("starts at once, with a first note soon after", () => {
    expect(ofKind(events, "drone")[0].time).toBe(0);
    expect(ofKind(events, "wave")[0].time).toBe(0);
    expect(ofKind(events, "pluck")[0].time).toBeLessThanOrEqual(6);
  });

  it("brings a wave in every 10 to 14 seconds", () => {
    for (const gap of gaps(ofKind(events, "wave").map((e) => e.time))) {
      expect(gap).toBeGreaterThanOrEqual(10);
      expect(gap).toBeLessThanOrEqual(14);
    }
  });

  it("never leaves the drone silent", () => {
    const drones = ofKind(events, "drone");
    drones.slice(1).forEach((drone, i) => {
      expect(drones[i].time + drones[i].duration).toBeGreaterThan(drone.time);
    });
  });

  it("leaves silence between short phrases of plucks", () => {
    let phrase = 1;
    for (const gap of gaps(ofKind(events, "pluck").map((e) => e.time))) {
      phrase = gap >= 5 ? 1 : phrase + 1;
      expect(phrase).toBeLessThanOrEqual(5);
      if (phrase > 1) expect(gap).toBeLessThanOrEqual(2);
    }
  });

  it("keeps calls and drums rare", () => {
    expect(ofKind(events, "drum").length).toBeLessThan(TEN_MINUTES / 10);
    expect(ofKind(events, "call").length).toBeLessThan(TEN_MINUTES / 10);
  });
});

describe("asking for the score in pieces", () => {
  it("gives each event once, in order, however far ahead it is asked", () => {
    const whole = createScore(seeded(9)).eventsUntil(120);
    const score = createScore(seeded(9));
    const pieces: IslandEvent[] = [];
    for (let time = 1; time <= 120; time += 1) pieces.push(...score.eventsUntil(time));

    expect(pieces).toEqual(whole);
    expect(whole.map((e) => e.time)).toEqual([...whole.map((e) => e.time)].sort((a, b) => a - b));
    expect(score.eventsUntil(120)).toEqual([]);
  });
});
