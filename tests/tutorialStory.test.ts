import { describe, expect, it } from "vitest";
import { freeColors, wearChoices } from "../lib/company/choices";
import { wearMask } from "../lib/company/wear";
import { grantStarterMask, mePayload, openTutorialCommonsOnlyPack, setMaskColor } from "../lib/engine";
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

  it("leaves no second Hau to wear when Tahu takes the tutorial's red one", async () => {
    const store = await playerWith([]);
    await grantStarterMask(PLAYER, RED_HAU, store);
    const { company, collection } = await mePayload(true, PLAYER, store);
    expect(freeColors("1", company, collection)).toEqual([]);
    const choices = wearChoices({ maskId: "1", look: "red", company, masks: collection, unmet: [] });
    expect(choices.map((c) => c.character)).toEqual(["tahu"]);
    await expect(setMaskColor(true, PLAYER, "1", "standard", store)).rejects.toThrow("Color not unlocked");
    for (const color of ["standard", "red", undefined]) {
      await expect(wearMask(true, PLAYER, { character: "you", maskId: "1", color }, store)).rejects.toThrow();
    }
    expect(await store.getCompany(PLAYER)).toEqual(company);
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

  it("leaves a waiting memory for Home", async () => {
    const store = await playerWith([]);
    await store.addStoryEntries(PLAYER, ["memory:starfish"], new Date());
    expect((await tutorialStory(PLAYER, false, store)).scenes).toEqual([]);
  });

  it("leaves the shrine for Home", async () => {
    const store = await playerWith([]);
    await store.addStoryEntries(PLAYER, ["shrine:found"], new Date());
    expect((await tutorialStory(PLAYER, false, store)).scenes).toEqual([]);
  });

  it("shows no scenes when a finished tutorial is played again", async () => {
    const store = await playerWith([]);
    await grantStarterMask(PLAYER, RED_HAU, store);
    expect((await tutorialStory(PLAYER, true, store)).scenes).toEqual([]);
  });
});
