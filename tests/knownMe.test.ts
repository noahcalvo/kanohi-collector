import { describe, expect, it } from "vitest";
import { knownMe } from "../app/lib/knownMe";
import type { MePayload, Scene } from "../lib/types";

// What a newer server can send, which the types here don't allow.
const newer = <T,>(value: unknown) => value as T;
const tahu: Scene = { kind: "arrival", keys: ["joined:tahu"], characters: ["tahu"] };

describe("the player's data from a newer server", () => {
  it("changes nothing it knows", () => {
    const me = {
      company: [{ character: "you" as const, worn: null }],
      scenes: [tahu, { kind: "ferry" as const, keys: ["ferry:request"], characters: [] }],
      chronicle: [{ key: "level:7:5", reached_at: null }],
      gifts: { waiting: [{ key: "level:7:5", kind: "pack" as const }], opened: 2 },
      lessons: ["packs" as const],
    };
    expect(knownMe(me)).toEqual(me);
    // An older server leaves fields out, and they stay out.
    expect(knownMe({ scenes: [tahu] })).toEqual({ scenes: [tahu] });
  });

  it("leaves out characters, moments, gifts and lessons it doesn't know", () => {
    expect(
      knownMe(
        newer<Partial<MePayload>>({
          company: [
            { character: "someone-new", worn: null },
            { character: "you", worn: null },
          ],
          chronicle: [
            { key: "newer:thing", reached_at: null },
            { key: "level:7:5", reached_at: null },
            { key: "joined:someone-new", reached_at: null },
            { key: "light", reached_at: null },
          ],
          gifts: {
            waiting: [
              { key: "newer:thing", kind: "pack" },
              { key: "level:7:5", kind: "box" },
            ],
            opened: 2,
          },
          lessons: ["dancing", "packs"],
        }),
      ),
    ).toEqual({
      company: [{ character: "you", worn: null }],
      chronicle: [{ key: "level:7:5", reached_at: null }],
      gifts: { waiting: [], opened: 2 },
      lessons: ["packs"],
    });
  });

  it("shows a region it doesn't know as the whole island", () => {
    const explores = (region: string | null) =>
      knownMe(newer<Partial<MePayload>>({ exploration: { region } }));
    expect(explores("ga")).toEqual({ exploration: { region: "ga" } });
    expect(explores(null)).toEqual({ exploration: { region: null } });
    expect(explores("a-newer-region")).toEqual({ exploration: { region: null } });
    // Before the sixth alliance it's null, and an older server leaves it out.
    expect(knownMe({ exploration: null })).toEqual({ exploration: null });
    expect(knownMe({ lessons: [] })).not.toHaveProperty("exploration");
  });

  it("keeps the shrine, and leaves characters it doesn't know out of its sets", () => {
    const shrine: Scene = { kind: "shrine", keys: ["shrine:found"], characters: [] };
    const you = { character: "you", worn: { mask_id: "1", color: "red" } };
    const saved_sets = [[{ character: "someone-new", worn: null }, you], null, null];
    expect(knownMe(newer<Partial<MePayload>>({ scenes: [shrine], saved_sets }))).toEqual({
      scenes: [shrine],
      saved_sets: [[you], null, null],
    });
    expect(knownMe({ saved_sets: null })).toEqual({ saved_sets: null });
  });

  it("leaves a friend's pack of a kind it doesn't know with the crab", () => {
    const lenas = { key: "friend:1", kind: "pack", from: "Lena" };
    const waiting = [lenas, { ...lenas, key: "friend:2", kind: "box" }, { key: "newer:1", kind: "pack" }];
    expect(
      knownMe(newer<Partial<MePayload>>({ friend_packs: { waiting, opened: 3 } })).friend_packs,
    ).toEqual({ waiting: [lenas], opened: 3 });
  });

  it("plays only the scenes it can, and keeps the rest of a gathering", () => {
    const { scenes } = knownMe(
      newer<Partial<MePayload>>({
        scenes: [
          { kind: "newer", keys: ["joined:tahu"], characters: [] },
          { kind: "ferry", keys: ["newer:thing"], characters: [] },
          { kind: "arrival", keys: ["joined:someone-new"], characters: ["someone-new"] },
          {
            kind: "gathering",
            keys: ["joined:tahu", "joined:someone-new"],
            characters: ["tahu", "someone-new"],
          },
        ],
      }),
    );
    // Only these keys can ever be marked as seen.
    expect(scenes).toEqual([{ kind: "gathering", keys: ["joined:tahu"], characters: ["tahu"] }]);
  });
});
