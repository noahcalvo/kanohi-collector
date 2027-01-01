import { describe, expect, it } from "vitest";
import { sceneOrder } from "../app/lib/sceneOrder";
import { pendingScenes } from "../lib/story/scenes";
import type { CharacterId, Scene } from "../lib/types";

const scene = (kind: Scene["kind"], key: string, ...characters: CharacterId[]): Scene => ({
  kind,
  keys: [key],
  characters,
});
const tahu = scene("arrival", "joined:tahu", "tahu");
const gali = scene("arrival", "joined:gali", "gali");
const ally = scene("ally", "ally:tahu");
const trust = scene("full-power", "full:tahu", "tahu");
const ferry = scene("ferry", "ferry:request");
const memory = scene("memory", "memory:starfish");
const shrine = scene("shrine", "shrine:found");

describe("what waits to be shown", () => {
  it("plays arrivals one after another, and keeps cards for after them", () => {
    expect(sceneOrder([tahu, trust, gali, ferry])).toEqual({
      arrivals: [tahu, gali],
      card: trust,
    });
  });

  it("gives a region's title the whole page, after the friends who earned it", () => {
    expect(sceneOrder([tahu, ally]).arrivals).toEqual([tahu, ally]);
  });

  it("keeps the ferry back until nobody else waits, so that skipping them never skips it", () => {
    expect(sceneOrder([ally, ferry])).toEqual({ arrivals: [ally], card: null });
    expect(sceneOrder([ferry, trust])).toEqual({ arrivals: [], card: trust });
    expect(sceneOrder([ferry])).toEqual({ arrivals: [ferry], card: null });
    expect(sceneOrder([])).toEqual({ arrivals: [], card: null });
  });

  it("keeps a memory back like the ferry, and lets the ferry go first", () => {
    expect(sceneOrder([trust, memory])).toEqual({ arrivals: [], card: trust });
    expect(sceneOrder([ferry, memory]).arrivals).toEqual([ferry]);
    expect(sceneOrder([memory]).arrivals).toEqual([memory]);
  });

  it("shows the shrine after the ferry and before a memory, once nobody else waits", () => {
    expect(sceneOrder([ferry, shrine, memory]).arrivals).toEqual([ferry]);
    expect(sceneOrder([shrine, memory]).arrivals).toEqual([shrine]);
    expect(sceneOrder([tahu, shrine]).arrivals).toEqual([tahu]);
    expect(sceneOrder([trust, shrine])).toEqual({ arrivals: [], card: trust });
  });

  it("gets them from the server in that order", () => {
    const reached_at = new Date("2026-12-31T12:00:00.000Z");
    const keys = ["memory:starfish", "shrine:found", "ferry:request", "full:tahu", "joined:tahu"];
    const entries = keys.map((key) => ({ key, reached_at, seen_at: null, gift_opened_at: null }));
    expect(pendingScenes(entries).map(({ kind }) => kind)).toEqual([
      "arrival",
      "full-power",
      "ferry",
      "shrine",
      "memory",
    ]);
  });
});
