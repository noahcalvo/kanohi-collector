import { describe, expect, it } from "vitest";
import { wearMask } from "../lib/company/wear";
import { mePayload, openPack } from "../lib/engine";
import { finishScenes } from "../lib/story/seen";
import type { CharacterId } from "../lib/types";
import { PACK, PLAYER, owned, playerWith } from "./fakePlayer";

const NEWER = "someone-new" as CharacterId;

/** Someone with Tahu, whose yellow Miru a newer version gave to someone new. */
async function withSomeoneNew() {
  const store = await playerWith(
    [
      owned("1", { unlocked_colors: ["red"], equipped_color: "red" }),
      owned("3", { unlocked_colors: ["standard", "yellow"] }),
    ],
    2,
  );
  await mePayload(true, PLAYER, store);
  await store.saveCompanyMember(PLAYER, { character: NEWER, worn: { mask_id: "3", color: "yellow" } });
  await store.addStoryEntries(PLAYER, ["newer:thing"], new Date());
  return store;
}

describe("a company with someone from a newer version", () => {
  it("opens Home, a pack and a wardrobe as if they weren't there", async () => {
    const store = await withSomeoneNew();
    const ids = async () => (await mePayload(true, PLAYER, store)).company.map((m) => m.character);
    expect(await ids()).not.toContain(NEWER);
    await openPack(true, PLAYER, PACK, { seed: "s1" }, store);
    await wearMask(true, PLAYER, { character: "you", maskId: "3", color: "standard" }, store);
    expect(await ids()).toEqual(expect.arrayContaining(["you", "tahu"]));
    expect(await store.getUnknownWorn(PLAYER)).toEqual([{ mask_id: "3", color: "yellow" }]);
  });

  it("keeps their mask on them, and says so in words", async () => {
    const store = await withSomeoneNew();
    await expect(
      wearMask(true, PLAYER, { character: "you", maskId: "3", color: "yellow" }, store),
    ).rejects.toMatchObject({ statusCode: 409, message: "Someone is already wearing the yellow one." });
    expect(await store.getUnknownWorn(PLAYER)).toEqual([{ mask_id: "3", color: "yellow" }]);
  });

  it("won't drop you into their color when you hand a friend yours", async () => {
    const both = { unlocked_colors: ["standard", "red"] };
    const store = await playerWith([owned("1", both), owned("3", both)]);
    await mePayload(true, PLAYER, store);
    await store.saveCompanyMember(PLAYER, { character: "tahu", worn: { mask_id: "3", color: "red" } });
    await store.saveCompanyMember(PLAYER, { character: "you", worn: { mask_id: "1", color: "red" } });
    await store.saveCompanyMember(PLAYER, { character: NEWER, worn: { mask_id: "1", color: "standard" } });
    const worn = async () => [await store.getCompany(PLAYER), await store.getUnknownWorn(PLAYER)];
    const before = await worn();

    await expect(
      wearMask(true, PLAYER, { character: "tahu", maskId: "1" }, store),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(await worn()).toEqual(before);
  });

  it("still has their moment, unseen, after everything else was", async () => {
    const store = await withSomeoneNew();
    await finishScenes(PLAYER, ["joined:tahu"], store);
    expect((await store.getStoryEntries(PLAYER)).find((e) => e.key === "newer:thing")).toMatchObject({
      seen_at: null,
      gift_opened_at: null,
    });
  });
});
