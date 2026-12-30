import { describe, expect, it } from "vitest";
import {
  CLOSED,
  isSkippable,
  isStrayChoice,
  isStrayClick,
  levelUpMoments,
  looksForMe,
  nextReveal,
  stageMs,
  type PackReveal,
  type RevealEvent,
  type RevealStage,
} from "../app/lib/packReveal";
import { isWearNews } from "../app/components/PackRevealCard";
import { newColorLabel } from "../lib/revealCopy";
import type { DrawResultItem, Rarity } from "../lib/types";
import tailwind from "../tailwind.config";

const play = (events: RevealEvent[], from: PackReveal = CLOSED) => events.reduce(nextReveal, from);
const ready = (...rarities: Rarity[]): RevealEvent => ({ type: "ready", rarities });
const OPEN: RevealEvent = { type: "open" };
const TORN: RevealEvent = { type: "torn", calm: false };
const TIME_UP: RevealEvent = { type: "timeUp" };
const CONTINUE: RevealEvent = { type: "continue", calm: false };
const at = (stage: RevealStage, index = 0, rarities: Rarity[] = ["COMMON", "RARE"]): PackReveal => ({
  stage,
  index,
  rarities,
  choice: null,
});

describe("a look inside", () => {
  const LOOK: RevealEvent = { type: "look" };
  const KEEP: RevealEvent = { type: "open", choice: "keep" };
  const looking = play([OPEN, LOOK]);

  it("comes between asking for the pack and tearing it, and remembers the choice", () => {
    const seen: string[] = [];
    let state = CLOSED;
    [OPEN, LOOK, KEEP, ready("COMMON", "RARE"), TORN, TIME_UP, TIME_UP, TIME_UP].forEach((event) => {
      state = nextReveal(state, event);
      seen.push(`${state.stage} ${state.choice}`);
    });
    expect(seen).toEqual([
      "waiting null", "look null", "waiting keep", "sealed keep",
      "rise keep", "guess keep", "turn keep", "shown keep",
    ]);
  });

  it("only comes as an answer to opening a pack", () => {
    (["idle", "sealed", "rise", "shown", "done", "error"] as const).forEach((stage) =>
      expect(nextReveal(at(stage), LOOK)).toEqual(at(stage)),
    );
  });

  it("waits for the player's choice, whatever else happens", () => {
    const others: RevealEvent[] = [
      TORN, TIME_UP, { type: "skip" }, CONTINUE, { type: "close" }, { type: "fail" },
      ready("COMMON", "COMMON"),
    ];
    expect(looking.stage).toBe("look");
    expect(play(others, looking)).toBe(looking);
    expect(stageMs(looking)).toBeNull();
  });

  it("takes Space and Enter for looking, never for choosing", () => {
    expect([0, 1, 2].map((found) => looksForMe("look", found))).toEqual([true, true, false]);
    (["idle", "waiting", "sealed", "rise", "shown", "done", "error"] as const).forEach((stage) =>
      expect(looksForMe(stage, 0)).toBe(false),
    );
  });

  it("can fail to save the choice, then be sent again or started over", () => {
    const failed = play([KEEP, { type: "fail" }], looking);
    expect(failed).toMatchObject({ stage: "error", choice: "keep" });
    expect(nextReveal(failed, KEEP)).toMatchObject({ stage: "waiting", choice: "keep" });
    expect(nextReveal(failed, OPEN)).toMatchObject({ stage: "waiting", choice: null });
  });
});

describe("nextReveal", () => {
  it("shows both masks in order, then the pack's summary", () => {
    const seen: string[] = [];
    let state = CLOSED;
    const events = [
      OPEN, ready("COMMON", "RARE"), TORN, TIME_UP, TIME_UP, TIME_UP, CONTINUE,
      TIME_UP, TIME_UP, TIME_UP, CONTINUE, TIME_UP, { type: "close" } as const,
    ];
    events.forEach((event) => {
      state = nextReveal(state, event);
      seen.push(`${state.stage} ${state.index}`);
    });

    expect(seen).toEqual([
      "waiting 0", "sealed 0", "rise 0", "guess 0", "turn 0", "shown 0",
      "rise 1", "guess 1", "turn 1", "shown 1", "both 1", "done 1", "idle 0",
    ]);
  });

  it("waits for a slow server, whatever the player does", () => {
    const waiting = play([OPEN]);
    const presses: RevealEvent[] = [TORN, TIME_UP, { type: "skip" }, CONTINUE, { type: "close" }];

    expect(play(presses, waiting)).toEqual(waiting);
  });

  it("fails only while waiting, and can be opened again", () => {
    expect(play([OPEN, { type: "fail" }]).stage).toBe("error");
    expect(play([OPEN, { type: "fail" }, OPEN]).stage).toBe("waiting");
    expect(nextReveal(at("turn"), { type: "fail" })).toEqual(at("turn"));
  });

  it("ignores an answer that comes after the dialog has closed", () => {
    expect(nextReveal(CLOSED, ready("RARE", "RARE"))).toEqual(CLOSED);
  });

  it.each(["rise", "guess"] as const)("skips the dark shape at %s, on to its color", (stage) => {
    expect(isSkippable(stage)).toBe(true);
    expect(nextReveal(at(stage, 1), { type: "skip" })).toEqual(at("turn", 1));
  });

  it("plays the color in full, however often the player taps", () => {
    const taps: RevealEvent[] = Array.from({ length: 5 }, () => ({ type: "skip" }));
    const turning = at("turn");

    expect(play(taps, at("rise"))).toEqual(turning);
    // The very same state, so its timer doesn't start again either.
    expect(play(taps, turning)).toBe(turning);
  });

  it.each(["idle", "waiting", "sealed", "turn", "shown", "both", "done", "error"] as const)(
    "has nothing to skip at %s",
    (stage) => {
      expect(isSkippable(stage)).toBe(false);
      expect(nextReveal(at(stage), { type: "skip" })).toEqual(at(stage));
    },
  );

  it("goes straight to each mask with reduced motion", () => {
    const first = play([OPEN, ready("COMMON", "MYTHIC"), { type: "torn", calm: true }]);
    expect(first).toMatchObject({ stage: "shown", index: 0 });
    expect(nextReveal(first, { type: "continue", calm: true })).toMatchObject({
      stage: "shown",
      index: 1,
    });
  });

  it("goes to the summary after the only mask of a one-mask pack", () => {
    expect(nextReveal(at("shown", 0, ["RARE"]), CONTINUE).stage).toBe("both");
  });

  it("closes only at the end or after an error, but can be reset at any time", () => {
    const stages = ["waiting", "sealed", "rise", "guess", "turn", "shown", "both"] as const;
    stages.forEach((stage) => {
      expect(nextReveal(at(stage), { type: "close" }).stage).toBe(stage);
      expect(nextReveal(at(stage), { type: "reset" })).toEqual(CLOSED);
    });
    expect(nextReveal(at("done"), { type: "close" })).toEqual(CLOSED);
    expect(nextReveal(at("error"), { type: "close" })).toEqual(CLOSED);
  });
});

describe("stageMs", () => {
  it("takes the demo's times, longer for a Mythic mask", () => {
    const times = (rarity: Rarity) =>
      (["rise", "guess", "turn"] as const).map((stage) => stageMs(at(stage, 0, [rarity, "COMMON"])));

    expect(times("COMMON")).toEqual([2300, 750, 1700]);
    expect(times("RARE")).toEqual([2300, 750, 1700]);
    expect(times("MYTHIC")).toEqual([3100, 1300, 2600]);
  });

  it("goes by the mask being shown, and brings the second one up faster", () => {
    const mythicSecond: Rarity[] = ["COMMON", "MYTHIC"];
    expect(stageMs(at("rise", 1, mythicSecond))).toBe(1400);
    expect(stageMs(at("turn", 1, mythicSecond))).toBe(2600);
    expect(stageMs(at("turn", 1, ["MYTHIC", "COMMON"]))).toBe(1700);
  });

  it("has no clock while it's the player's or the server's turn", () => {
    (["idle", "waiting", "sealed", "shown", "done", "error"] as const).forEach((stage) =>
      expect(stageMs(at(stage))).toBeNull(),
    );
  });
});

describe("levelUpMoments", () => {
  const same = { level_before: 2, level_after: 2 };
  const up = { level_before: 2, level_after: 3 };

  it("has a moment only for a level that goes up, and none with reduced motion", () => {
    expect(levelUpMoments(up, false)).toHaveLength(1);
    expect(levelUpMoments(same, false)).toBeNull();
    expect(levelUpMoments(up, true)).toBeNull();
    expect(levelUpMoments(undefined, false)).toBeNull();
  });

  it("is over when the last of its animations is", () => {
    const animations = tailwind.theme!.extend!.animation as Record<string, string>;
    const ends = ["bar-fill-over", "bar-refill", "level-in", "level-out"].flatMap((name) =>
      // Each one's first time is how long it takes, and the second how long it waits.
      animations[name].split(",").map((one) => {
        const [lasts, waits] = one.match(/\d+(?=ms)/g)!.map(Number);
        return lasts + waits;
      }),
    );
    expect(levelUpMoments(up, false)).toEqual([Math.max(...ends)]);
  });

  it("is the same list every time, so its clock doesn't start again", () => {
    expect(levelUpMoments(up, false)).toBe(levelUpMoments({ ...up }, false));
  });
});

describe("isStrayClick", () => {
  const SHOWN_AT = 5000;

  it("takes a press that began and ended with the button there", () => {
    expect(isStrayClick({ downAt: 5600, upAt: 5700 }, SHOWN_AT, 5701)).toBe(false);
  });

  it("ignores a press that began before the button was there", () => {
    expect(isStrayClick({ downAt: 4900, upAt: 5400 }, SHOWN_AT, 5401)).toBe(true);
    expect(isStrayClick({ downAt: 4900, upAt: null }, SHOWN_AT, 7000)).toBe(true);
  });

  it("ignores the second half of a double tap", () => {
    expect(isStrayClick({ downAt: 5150, upAt: 5200 }, SHOWN_AT, 5201)).toBe(true);
  });

  it("takes a click with no press behind it, as from a screen reader", () => {
    expect(isStrayClick(null, SHOWN_AT, 6000)).toBe(false);
    expect(isStrayClick({ downAt: 100, upAt: 200 }, SHOWN_AT, 6000)).toBe(false);
  });
});

describe("isStrayChoice", () => {
  const FOUND_AT = 5000;
  const press = (downAt: number) => ({ downAt, upAt: downAt + 80 });

  // With reduced motion the choice appears at once, right where "Look for me" was.
  it.each([150, 320, 400, 500, 650])("ignores a second press %i ms after the question", (ms) => {
    const downAt = FOUND_AT + ms - 80;
    expect(isStrayChoice(press(downAt), FOUND_AT, downAt + 81)).toBe(true);
  });

  it("takes a press by someone who has seen the question", () => {
    expect(isStrayChoice(press(5900), FOUND_AT, 5981)).toBe(false);
    expect(isStrayChoice(null, FOUND_AT, 6000)).toBe(false);
  });

  it("ignores a press that began before the question, however long it was held", () => {
    expect(isStrayChoice({ downAt: 4900, upAt: 7000 }, FOUND_AT, 7001)).toBe(true);
  });
});

describe("isWearNews", () => {
  const colored = { mask_id: "1", color: "red", is_new: false, was_color_new: true } as DrawResultItem;

  it("is a mask or a color the player didn't have", () => {
    expect(isWearNews(colored)).toBe(true);
    expect(isWearNews({ ...colored, was_color_new: false })).toBe(false);
  });

  it("isn't a companion's color, which only they can wear", () => {
    const purple = { ...colored, mask_id: "6", color: "purple" };
    expect(isWearNews(purple)).toBe(false);
    expect(isWearNews({ ...purple, color: "black" })).toBe(true);
    expect(newColorLabel(purple)).toBe("New color: Purple");
  });
});
