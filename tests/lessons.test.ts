import { describe, expect, it } from "vitest";
import {
  NO_LESSONS_YET,
  lessonShowing,
  nextLessons,
  packLesson,
} from "../app/lib/lessons";
import { mePayload } from "../lib/engine";
import { LESSONS, LESSONS_BEGIN, lessonText, waitingLessons } from "../lib/story/lessons";
import { finishScenes } from "../lib/story/seen";
import type { DrawResultItem } from "../lib/types";
import { PLAYER, owned, playerWith } from "./fakePlayer";

describe("lessons a player still has to see", () => {
  it("are none for anyone who finished the tutorial before there were lessons", async () => {
    const store = await playerWith([owned("1", { unlocked_colors: ["red"] })]);
    expect((await mePayload(true, PLAYER, store)).lessons).toEqual([]);
  });

  it("start with the tutorial's end, and each goes once it was shown", async () => {
    const store = await playerWith([]);
    await store.addStoryEntries(PLAYER, [LESSONS_BEGIN], new Date());
    expect((await mePayload(true, PLAYER, store)).lessons).toEqual([...LESSONS]);

    await finishScenes(PLAYER, ["lesson:powers", "lesson:nonsense"], store);
    const me = await mePayload(true, PLAYER, store);
    expect(me.lessons).toEqual(LESSONS.filter((id) => id !== "powers"));
    expect(me.scenes).toEqual([]);
    expect(me.chronicle).toEqual([]);
    expect((await store.getStoryEntries(PLAYER)).map(({ key }) => key)).not.toContain(
      "lesson:nonsense",
    );
  });

  it("can't be started by showing one", async () => {
    const store = await playerWith([]);
    await finishScenes(PLAYER, ["lesson:powers", LESSONS_BEGIN], store);
    expect(waitingLessons(await store.getStoryEntries(PLAYER))).toEqual([]);
  });
});

describe("the words of the lessons", () => {
  it("are the approved ones", () => {
    expect(lessonText.packs(4)).toBe(
      "Packs arrive even while you're away. You have room for 4 packs.",
    );
    expect(lessonText.powers).toBe(
      "A mask's power helps your whole company while someone wears it.",
    );
    expect(lessonText.wearer).toBe("Choose who wears this mask. You can change your mind later.");
    expect(lessonText.wearerOnCard).toBe(
      "Choose a mask for this character. You can change it later.",
    );
    expect(lessonText.wearerOnYours).toBe("You can wear any mask you've collected.");
    expect(lessonText.colors).toBe(
      "A new color can bring someone to your company. Toa wear Rares in their color. Turaga wear Commons in theirs.",
    );
    expect(lessonText.leveling).toBe(
      "Finding a mask again gives it protodermis. Fill the bar to raise its level.",
    );
    expect(lessonText.trust("tahu")).toBe(
      "You've earned Tahu's trust. Every mask they can wear now gives full power.",
    );
  });
});

describe("one lesson at a time", () => {
  const all = [...LESSONS];
  const run = (...actions: Parameters<typeof nextLessons>[1][]) =>
    actions.reduce(nextLessons, NO_LESSONS_YET);

  it("shows the latest that asked, and goes back to the one before", () => {
    const both = run({ type: "ask", id: "packs" }, { type: "ask", id: "wearer" });
    expect(lessonShowing(both, all)).toBe("wearer");
    expect(lessonShowing(nextLessons(both, { type: "leave", id: "wearer" }), all)).toBe("packs");
  });

  it("shows nothing the player has already seen", () => {
    expect(lessonShowing(run({ type: "ask", id: "packs" }), ["powers"])).toBeNull();
  });

  it("stays while it's read, though the server already knows it was shown", () => {
    const read = run({ type: "ask", id: "packs" }, { type: "shown", id: "packs" });
    expect(lessonShowing(read, [])).toBe("packs");
  });

  it("is over once it's dismissed, or left after it was shown", () => {
    const read = run({ type: "ask", id: "packs" }, { type: "shown", id: "packs" });
    expect(lessonShowing(nextLessons(read, { type: "dismiss", id: "packs" }), all)).toBeNull();
    const back = [
      { type: "leave", id: "packs" } as const,
      { type: "ask", id: "packs" } as const,
    ].reduce(nextLessons, read);
    expect(lessonShowing(back, all)).toBeNull();
  });

  it("comes again if it was never on screen", () => {
    const missed = run(
      { type: "ask", id: "packs" },
      { type: "leave", id: "packs" },
      { type: "ask", id: "packs" },
    );
    expect(lessonShowing(missed, all)).toBe("packs");
  });
});

describe("the lesson of a pack", () => {
  const pull = (more: Partial<DrawResultItem>): DrawResultItem =>
    ({
      mask_id: "7",
      rarity: "COMMON",
      color: "standard",
      is_new: true,
      was_color_new: false,
      essence_awarded: 0,
      ...more,
    }) as DrawResultItem;
  const color = pull({ color: "orange", was_color_new: true });
  const again = pull({ is_new: false, essence_awarded: 100 });
  const all = [...LESSONS];

  it("is the new color first, and leveling waits for another pack", () => {
    expect(packLesson([again, color], all)).toEqual({ index: 1, id: "colors" });
    const both = pull({ color: "orange", was_color_new: true, is_new: false, essence_awarded: 100 });
    expect(packLesson([both], all)).toEqual({ index: 0, id: "colors" });
  });

  it("is leveling for a duplicate, once colors are known", () => {
    expect(packLesson([color, again], ["leveling"])).toEqual({ index: 1, id: "leveling" });
    expect(packLesson([again], all)).toEqual({ index: 0, id: "leveling" });
  });

  it("is nothing for a gray new mask, or for Vahi, which brings nobody", () => {
    expect(packLesson([pull({ was_color_new: true })], all)).toBeNull();
    const vahi = pull({ mask_id: "13", rarity: "MYTHIC", color: "gold", was_color_new: true });
    expect(packLesson([vahi], all)).toBeNull();
  });

  it("is nothing for a companion's color, which nobody else can wear", () => {
    const blueHuna = pull({ color: "blue", is_new: false, was_color_new: true });
    expect(packLesson([blueHuna], ["colors"])).toBeNull();
  });

  it("is still leveling for a duplicate in a companion's color, as that's about the mask", () => {
    const blueHuna = pull({ color: "blue", is_new: false, was_color_new: true, essence_awarded: 100 });
    expect(packLesson([blueHuna], ["leveling"])).toEqual({ index: 0, id: "leveling" });
  });
});
