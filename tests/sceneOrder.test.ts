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
const trust = scene("full-power", "full:tahu", "tahu");
const ferry = scene("ferry", "ferry:request");

describe("what waits to be shown", () => {
  it("plays arrivals one after another, and keeps cards for after them", () => {
    expect(sceneOrder([tahu, trust, gali, ferry])).toEqual({
      arrivals: [tahu, gali],
      card: trust,
    });
  });

  it("has one card at a time, with the ferry after any friend", () => {
    expect(sceneOrder([ferry, trust])).toEqual({ arrivals: [], card: trust });
    expect(sceneOrder([ferry])).toEqual({ arrivals: [], card: ferry });
    expect(sceneOrder([])).toEqual({ arrivals: [], card: null });
  });
});
