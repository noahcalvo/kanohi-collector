import { describe, expect, it } from "vitest";
import { FAST_FORWARD } from "../app/lib/pace";
import { stageMs, type PackReveal, type RevealStage } from "../app/lib/packReveal";
import { hurryCue, landingSound, revealCues } from "../app/lib/sound/revealSounds";
import type { DrawResultItem, Rarity } from "../lib/types";

const pull = (over: Partial<DrawResultItem> = {}) =>
  ({
    rarity: "COMMON",
    is_new: true,
    color: "standard",
    was_color_new: true,
    essence_awarded: 0,
    level_before: 1,
    level_after: 1,
    ...over,
  }) as DrawResultItem;

const at = (stage: RevealStage, over: Partial<PackReveal> = {}): PackReveal => ({
  stage,
  index: 0,
  rarities: ["COMMON", "COMMON"],
  choice: null,
  ...over,
});

/** The cues of a stage as a list of names and starts, in hundredths of a second. */
const heard = (reveal: PackReveal, item = pull(), calm = false) =>
  revealCues(reveal, item, calm).map(
    ({ name, options }) => `${name} ${Math.round((options?.delay ?? 0) * 100) / 100}`,
  );

describe("landingSound", () => {
  it.each<[Rarity, boolean, string]>([
    ["COMMON", true, "newCommon"],
    ["RARE", true, "newRare"],
    ["MYTHIC", true, "mythic"],
    ["COMMON", false, "duplicate"],
    ["RARE", false, "duplicate"],
    ["MYTHIC", false, "mythic"],
  ])("for a %s, new: %s, is %s", (rarity, is_new, name) => {
    expect(landingSound({ rarity, is_new })).toBe(name);
  });
});

describe("revealCues", () => {
  it("opens the pack once, and lets every mask rise until its stage ends", () => {
    expect(heard(at("rise"))).toEqual(["tearOff 0", "rise 0.12"]);
    expect(heard(at("rise", { index: 1 }))).toEqual(["rise 0.39"]);
    [0, 1].forEach((index) => {
      const reveal = at("rise", { index });
      const rise = revealCues(reveal, pull(), false).find(({ name }) => name === "rise")!;
      expect(rise.stops).toBe(true);
      expect(rise.options!.delay! + rise.options!.seconds!).toBeCloseTo(stageMs(reveal)! / 1000);
    });
  });

  it("gives nothing away before the mask lands", () => {
    const pulls = [
      pull(),
      pull({ is_new: false, was_color_new: false, essence_awarded: 100, level_after: 2 }),
      pull({ rarity: "RARE", color: "orange" }),
    ];
    (["waiting", "look", "sealed", "rise", "guess"] as const).forEach((stage) => {
      const cues = pulls.map((item) => revealCues(at(stage), item, false));
      cues.forEach((cue) => expect(cue).toEqual(cues[0]));
    });
    // In the turn, only the swell comes first, and it ends where the landing begins.
    pulls.forEach((item) => {
      const [flood, landing] = revealCues(at("turn"), item, false);
      expect(flood.name).toBe("flood");
      expect(landing.name).toBe(landingSound(item));
      expect(flood.options!.delay! + flood.options!.seconds!).toBeCloseTo(landing.options!.delay!);
    });
  });

  it("lands with the light, and then chimes for a new color", () => {
    expect(heard(at("turn"))).toEqual(["flood 0.2", "newCommon 1.05"]);
    expect(heard(at("turn"), pull({ color: "orange" }))).toEqual([
      "flood 0.2",
      "newCommon 1.05",
      "newColor 1.6",
    ]);
    expect(heard(at("turn"), pull({ color: "orange", was_color_new: false }))).toEqual([
      "flood 0.2",
      "newCommon 1.05",
    ]);
    const mythic = at("turn", { rarities: ["MYTHIC", "COMMON"] });
    expect(heard(mythic, pull({ rarity: "MYTHIC", color: "gold" }))).toEqual([
      "flood 0.31",
      "mythic 1.61",
      "newColor 2.71",
    ]);
  });

  it("chimes for gray only when it's found later, on a mask you already had", () => {
    expect(heard(at("turn"), pull())).not.toContain("newColor 1.6");
    expect(heard(at("turn"), pull({ is_new: false }))).toContain("newColor 1.6");
  });

  it("lets a landing ring on when the player continues", () => {
    revealCues(at("turn"), pull({ color: "orange" }), false).forEach((cue) => {
      expect(cue.stops).toBeUndefined();
    });
  });

  it("follows the protodermis bar, and stops with it", () => {
    expect(heard(at("shown"))).toEqual([]);
    const duplicate = pull({ is_new: false, essence_awarded: 100 });
    expect(heard(at("shown"), duplicate)).toEqual(["protodermis 0.6"]);
    const leveled = { ...duplicate, level_after: 2 };
    expect(heard(at("shown"), leveled)).toEqual(["protodermis 0.6", "levelUp 1.5"]);
    revealCues(at("shown"), leveled, false).forEach((cue) => expect(cue.stops).toBe(true));
  });

  it("says it all as the mask fades in, with reduced motion", () => {
    const item = pull({ color: "orange", is_new: false, essence_awarded: 100, level_after: 2 });
    expect(heard(at("shown"), item, true)).toEqual([
      "tearOff 0",
      "duplicate 0.3",
      "newColor 0.85",
      "levelUp 1.2",
    ]);
    expect(heard(at("shown", { index: 1 }), pull(), true)).toEqual(["newCommon 0.3"]);
  });

  it("goes with a pack that's swapped, and with no other", () => {
    expect(heard(at("waiting", { choice: "swap" }))).toEqual(["packLeaves 0"]);
    expect(heard(at("sealed", { choice: "swap" }))).toEqual(["packArrives 0"]);
    ([null, "keep"] as const).forEach((choice) => {
      expect(heard(at("waiting", { choice }))).toEqual([]);
      expect(heard(at("sealed", { choice }))).toEqual([]);
    });
  });

  it("is quiet when there is nothing to hear", () => {
    (["idle", "look", "guess", "both", "done", "error"] as const).forEach((stage) => {
      expect(heard(at(stage))).toEqual([]);
    });
    expect(revealCues(at("turn"), undefined, false)).toEqual([]);
    expect(revealCues(at("shown"), undefined, true)).toEqual([]);
  });
});

describe("hurryCue", () => {
  const leveled = pull({ is_new: false, essence_awarded: 100, level_after: 2 });
  const [fills, levelUp] = revealCues(at("shown"), leveled, false);

  it("brings on sooner what is still to come, and skips none of it", () => {
    expect(hurryCue(levelUp, 0.5)).toEqual({
      ...levelUp,
      options: { delay: 1 / FAST_FORWARD },
    });
    const { options } = hurryCue(fills, 0.1)!;
    expect(options!.delay).toBeCloseTo(0.5 / FAST_FORWARD);
    expect(options!.seconds).toBeCloseTo(0.9 / FAST_FORWARD);
    expect(options!.progress).toBe(0);
  });

  it("goes on with the filling bar from where it was", () => {
    const { options } = hurryCue(fills, 0.9)!;
    expect(options!.delay).toBe(0);
    expect(options!.seconds).toBeCloseTo(0.6 / FAST_FORWARD);
    expect(options!.progress).toBeCloseTo(1 / 3);
  });

  it("leaves alone what is over, or already rings", () => {
    expect(hurryCue(fills, 1.6)).toBeNull();
    expect(hurryCue(levelUp, 1.6)).toBeNull();
  });
});
