import { describe, expect, it } from "vitest";
import { sceneOrder } from "../app/lib/sceneOrder";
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
});
