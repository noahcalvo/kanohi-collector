import { describe, expect, it } from "vitest";
import { grantStarterMask, openTutorialCommonsOnlyPack } from "../lib/engine";
import { tutorialStory } from "../lib/tutorial/service";
import { PLAYER, playerWith } from "./fakePlayer";

const RED_HAU = { mask_id: "1", color: "red" };
const kinds = (story: Awaited<ReturnType<typeof tutorialStory>>) =>
  story.scenes.map(({ kind, characters }) => `${kind} ${characters}`);

describe("the story during the tutorial", () => {
  it("has nobody at first, then the Toa whose Great Mask you claimed", async () => {
    const store = await playerWith([]);
    expect((await tutorialStory(PLAYER, false, store)).scenes).toEqual([]);

    await grantStarterMask(PLAYER, RED_HAU, store);
    const story = await tutorialStory(PLAYER, false, store);
    expect(kinds(story)).toEqual(["arrival tahu"]);
    expect(story.company).toContainEqual({ character: "tahu", worn: RED_HAU });
  });

  it("plays a scene again after a reload, until it has been seen", async () => {
    const store = await playerWith([]);
    await grantStarterMask(PLAYER, RED_HAU, store);
    expect(await tutorialStory(PLAYER, false, store)).toEqual(
      await tutorialStory(PLAYER, false, store),
    );
    await store.markStorySeen(PLAYER, ["joined:tahu"], new Date());
    expect((await tutorialStory(PLAYER, false, store)).scenes).toEqual([]);
  });

  it.each([
    ["brings the Turaga whose color it held", "seed-4", ["arrival nokama"]],
    ["brings nobody if both masks were gray", "seed-0", []],
  ])("opens a starter pack that %s", async (_, seed, arrived) => {
    const store = await playerWith([]);
    await grantStarterMask(PLAYER, RED_HAU, store);
    await store.markStorySeen(PLAYER, ["joined:tahu"], new Date());
    const { masks } = await openTutorialCommonsOnlyPack(true, PLAYER, { seed }, store);

    const story = await tutorialStory(PLAYER, false, store);
    expect(kinds(story)).toEqual(arrived);
    const colored = masks.filter(({ color }) => color !== "standard");
    expect(story.company.slice(2).map(({ worn }) => worn)).toEqual(
      colored.map(({ mask_id, color }) => ({ mask_id, color })),
    );
  });

  it("shows no scenes when a finished tutorial is played again", async () => {
    const store = await playerWith([]);
    await grantStarterMask(PLAYER, RED_HAU, store);
    expect((await tutorialStory(PLAYER, true, store)).scenes).toEqual([]);
  });
});
