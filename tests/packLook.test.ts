import { describe, expect, it } from "vitest";
import { LOOK_GONE, LOOK_GONE_LINE } from "../lib/constants";
import { openPackForUser, openTutorialCommonsOnlyPack } from "../lib/engine";
import { regionOf } from "../lib/exploration/regions";
import { describeLook, isLook } from "../lib/packs/look";
import type { GameStore } from "../lib/store/gameStore";
import { syncStory } from "../lib/story/sync";
import type {
  CharacterId,
  CompanyMember,
  EventRow,
  LookAction,
  OpenResult,
  PackAnswer,
  PackLook,
  UserMask,
} from "../lib/types";
import { PACK, PLAYER, owned, playerWith, setPacks, storedPacks } from "./fakePlayer";

const AKAKU = "5";
const VAHI = "13";

/** Kopaka is there from the start, in his own white Akaku. */
const akaku = (level: number) => owned(AKAKU, { unlocked_colors: ["white"], level });

async function player(masks: UserMask[] = [akaku(5)], { packs = 1, dry = 0 } = {}) {
  // Copies, as opening a pack changes the masks it's given.
  const store = await playerWith(masks.map((mask) => ({ ...mask })), packs);
  await syncStory(PLAYER, store);
  const progress = (await store.getUserPackProgress(PLAYER, PACK))!;
  await store.upsertUserPackProgress({ ...progress, pity_counter: dry });
  return store;
}

type Options = Parameters<typeof openPackForUser>[2];

async function ask(store: GameStore, opts: Options): Promise<PackAnswer> {
  return openPackForUser(await store.getOrCreateUser(true, PLAYER), PACK, opts, store);
}

function opened(answer: PackAnswer): OpenResult {
  if (isLook(answer)) throw new Error("expected an opened pack, got a look");
  return answer;
}

const ids = (list: { mask_id: string }[]) => list.map((m) => m.mask_id);
const dryPacks = async (store: GameStore) =>
  (await store.getUserPackProgress(PLAYER, PACK))!.pity_counter;

/** Asks as new players until one gets a look that fits. */
async function seeing(
  make: () => Promise<GameStore> = () => player(),
  fits: (look: PackLook) => boolean = () => true,
): Promise<{ store: GameStore; look: PackLook; choose: (action: LookAction, seed?: string) => Promise<OpenResult> }> {
  for (let i = 0; i < 2_000; i += 1) {
    const store = await make();
    const answer = await ask(store, { seed: `seeing-${i}`, canLook: true });
    if (!isLook(answer) || !fits(answer.look)) continue;
    const { look } = answer;
    const choose = async (action: LookAction, seed = "chosen") =>
      opened(await ask(store, { seed, canLook: true, choice: { action, mask_ids: ids(look.masks) } }));
    return { store, look, choose };
  }
  throw new Error("no look fits");
}

describe("how often a look comes", () => {
  const share = async (masks: UserMask[]) => {
    let looks = 0;
    for (let i = 0; i < 2_000; i += 1) {
      if (isLook(await ask(await player(masks), { seed: `look-${i}`, canLook: true }))) looks += 1;
    }
    return looks / 2_000;
  };

  it("is 1 pack in 10 for Kopaka's level 1 Akaku", async () => {
    const looks = await share([akaku(1)]);
    expect(looks).toBeGreaterThan(0.08);
    expect(looks).toBeLessThan(0.12);
  });

  it("is half of all packs at level 5", async () => {
    const looks = await share([akaku(5)]);
    expect(looks).toBeGreaterThan(0.45);
    expect(looks).toBeLessThan(0.55);
  });

  it("is never while nobody wears one", async () => {
    // Gray, so no friend can wear it, and you haven't put it on.
    expect(await share([owned(AKAKU, { level: 5 })])).toBe(0);
  });
});

describe("a look", () => {
  it("spends nothing, and leaves two masks waiting", async () => {
    const { store, look } = await seeing(() => player([akaku(5)], { packs: 2, dry: 7 }));
    expect(look.masks).toHaveLength(2);
    expect(await store.getWaitingLook(PLAYER, PACK)).toEqual(ids(look.masks));
    expect(await storedPacks(store)).toBe(2);
    expect(await dryPacks(store)).toBe(7);
    expect(ids(await store.getUserMasks(PLAYER))).toEqual([AKAKU]);
  });

  it("says nothing about colors but how many are left", async () => {
    const { look } = await seeing();
    expect(Object.keys(look).sort()).toEqual(["by", "masks"]);
    look.masks.forEach((mask) =>
      expect(Object.keys(mask).sort()).toEqual([
        "colors_to_find", "level", "mask_id", "name", "rarity",
      ]),
    );
  });

  it("is the same one however often it's asked for, whoever wears what by then", async () => {
    const { store, look } = await seeing(() =>
      player([akaku(5), owned("1", { unlocked_colors: ["white"] })]),
    );
    await store.saveCompanyMember(PLAYER, {
      character: "kopaka",
      worn: { mask_id: "1", color: "white" },
    });
    for (let i = 0; i < 20; i += 1) {
      expect(await ask(store, { seed: `again-${i}`, canLook: true })).toEqual({
        look: { by: null, masks: look.masks },
      });
    }
    expect(await storedPacks(store)).toBe(1);
  });

  it("isn't touched by the starter pack", async () => {
    const { store, look } = await seeing();
    await openTutorialCommonsOnlyPack(true, PLAYER, { seed: "starter" }, store);
    expect(await store.getWaitingLook(PLAYER, PACK)).toEqual(ids(look.masks));
    expect(await storedPacks(store)).toBe(1);
  });
});

describe("what a look says", () => {
  const describe2 = (maskIds: string[], masks: UserMask[], company: CompanyMember[] = []) =>
    describeLook(maskIds, company, masks);

  it("gives the level and colors left of a mask you own, and calls the other new", () => {
    const huna = owned("7", { level: 4, unlocked_colors: ["orange", "lime", "tan"] });
    expect(describe2(["7", "3"], [huna]).masks).toEqual([
      { mask_id: "7", name: "Huna", rarity: "COMMON", level: 4, colors_to_find: 4 },
      { mask_id: "3", name: "Miru", rarity: "RARE", level: null, colors_to_find: 7 },
    ]);
    huna.unlocked_colors.push("standard");
    expect(describe2(["7"], [huna]).masks[0].colors_to_find).toBe(3);
  });

  it("finds no colors left in Vahi, which only comes in gold", () => {
    const facts = { mask_id: VAHI, name: "Vahi", rarity: "MYTHIC", colors_to_find: 0 };
    expect(describe2([VAHI], []).masks).toEqual([{ ...facts, level: null }]);
    expect(describe2([VAHI], [owned(VAHI, { unlocked_colors: ["gold"] })]).masks).toEqual([
      { ...facts, level: 1 },
    ]);
  });

  describe("in a region", () => {
    const missing = (maskId: string, masks: UserMask[], key: string | null = "ga") =>
      describeLook([maskId], [], masks, regionOf(key)).masks[0].missing_color;
    const miru = (...unlocked_colors: string[]) => [owned("3", { unlocked_colors })];
    const huna = (...unlocked_colors: string[]) => [owned("7", { unlocked_colors })];

    it("names the color of its rarity there, while a mask you own misses it", () => {
      expect(missing("3", miru("standard", "red"))).toBe("blue");
      expect(missing("7", huna("standard"))).toBe("perriwinkle");
      // Blue is for the Rares there.
      expect(missing("7", huna("blue"))).toBe("perriwinkle");
      expect(missing("3", miru("standard"), "ta")).toBe("red");
    });

    it("says nothing of a mask you have in it, of a new one, or of Vahi", () => {
      expect(missing("3", miru("blue"))).toBeNull();
      expect(missing("7", huna("standard", "perriwinkle"))).toBeNull();
      expect(missing("3", [])).toBeNull();
      expect(missing(VAHI, [])).toBeNull();
      expect(missing(VAHI, [owned(VAHI, { unlocked_colors: ["gold"] })])).toBeNull();
    });

    it("isn't there at all on the whole island", () => {
      expect(describeLook(["3"], [], miru("standard"), null).masks[0]).not.toHaveProperty("missing_color");
    });
  });

  describe("about who gave it", () => {
    const wears = (character: CharacterId, color: string, mask_id = AKAKU): CompanyMember => ({
      character,
      worn: { mask_id, color },
    });
    const everyColor = owned(AKAKU, { unlocked_colors: ["red", "white"] });
    const by = (company: CompanyMember[], more: UserMask[] = []) =>
      describe2(["7", "8"], [everyColor, ...more], company).by;

    it("names the only one who wears an Akaku", () => {
      expect(by([wears("you", "standard")])).toBe("you");
      expect(by([wears("you", "red", "1"), wears("tahu", "red")])).toBe("tahu");
    });

    it("names whoever gives the most power", () => {
      const redRares = ["1", "2", "3"].map((id) => owned(id, { unlocked_colors: ["red"] }));
      expect(by([wears("you", "standard"), wears("tahu", "red")], redRares)).toBe("tahu");
    });

    it("names Kopaka on a tie, and otherwise the first of the cast", () => {
      const vahi = owned(VAHI, { unlocked_colors: ["gold"] });
      expect(by([wears("you", "standard"), wears("kopaka", "white")], [vahi])).toBe("kopaka");
      expect(by([wears("you", "standard"), wears("tahu", "red")])).toBe("you");
    });

    it("names nobody once no one wears one", () => {
      expect(by([{ character: "you", worn: null }, wears("kopaka", "white", "1")])).toBeNull();
    });
  });
});

describe("keeping a pack", () => {
  it("opens the masks that were seen, in order, and spends that pack", async () => {
    const { store, look, choose } = await seeing(() => player([akaku(5)], { packs: 2 }));
    const result = await choose("keep");
    expect(ids(result.masks)).toEqual(ids(look.masks));
    expect(result.masks.map((m) => m.rarity)).toEqual(look.masks.map((m) => m.rarity));
    expect(await storedPacks(store)).toBe(1);
    expect(await store.getWaitingLook(PLAYER, PACK)).toEqual([]);
  });

  it("counts toward the guaranteed Rare by what was in it", async () => {
    const plain = (look: PackLook) => look.masks.every((m) => m.rarity === "COMMON");
    const make = () => player([akaku(5)], { dry: 5 });
    const dull = await seeing(make, plain);
    await dull.choose("keep");
    expect(await dryPacks(dull.store)).toBe(6);
    const good = await seeing(make, (look) => !plain(look));
    await good.choose("keep");
    expect(await dryPacks(good.store)).toBe(0);
  });
});

describe("swapping a pack", () => {
  it("opens another one for the price of one, and never looks into that", async () => {
    const other: string[] = [];
    for (let i = 0; i < 200; i += 1) {
      const { store, look, choose } = await seeing(() => player([akaku(5)], { packs: 2 }));
      const result = await choose("swap", `swap-${i}`);
      expect(await storedPacks(store)).toBe(1);
      expect(await store.getWaitingLook(PLAYER, PACK)).toEqual([]);
      other.push(String(ids(result.masks).join() !== ids(look.masks).join()));
    }
    // A fresh draw may match by chance, but rarely.
    expect(other.filter((differs) => differs === "true").length).toBeGreaterThan(150);
  });

  it("leaves the guaranteed Rare with the pack that's opened", async () => {
    const { store, look, choose } = await seeing(() => player([akaku(5)], { dry: 20 }));
    expect(look.masks.some((m) => m.rarity !== "COMMON")).toBe(true);
    const result = await choose("swap");
    expect(result.masks.some((m) => m.rarity !== "COMMON")).toBe(true);
    expect(await dryPacks(store)).toBe(0);
  });

  it("doesn't count a Rare that was swapped away", async () => {
    const make = () => player([akaku(5)], { dry: 5 });
    for (let i = 0; ; i += 1) {
      const { store, choose } = await seeing(make, (look) =>
        look.masks.some((m) => m.rarity !== "COMMON"),
      );
      const result = await choose("swap", `dull-${i}`);
      if (result.masks.some((m) => m.rarity !== "COMMON")) continue;
      expect(await dryPacks(store)).toBe(6);
      return;
    }
  });
});

describe("a choice about a look that isn't the one waiting", () => {
  const gone = { statusCode: 409, message: LOOK_GONE_LINE, extra: { code: LOOK_GONE } };

  it.each(["keep", "swap"] as const)("opens nothing when none is waiting (%s)", async (action) => {
    const store = await player();
    const choice = { action, mask_ids: ["7", "8"] };
    await expect(ask(store, { canLook: true, choice })).rejects.toMatchObject(gone);
    expect(await storedPacks(store)).toBe(1);
    // It was opened elsewhere, so that's what it says even with no pack left.
    await setPacks(store, 0);
    await expect(ask(store, { canLook: true, choice })).rejects.toMatchObject(gone);
  });

  it.each(["keep", "swap"] as const)("opens nothing when a newer one is (%s)", async (action) => {
    const { store, look } = await seeing();
    const older = ids(look.masks).map((id) => (id === "7" ? "8" : "7"));
    await expect(
      ask(store, { canLook: true, choice: { action, mask_ids: older } }),
    ).rejects.toMatchObject(gone);
    expect(await store.getWaitingLook(PLAYER, PACK)).toEqual(ids(look.masks));
    expect(await storedPacks(store)).toBe(1);
  });
});

describe("a page from before looks", () => {
  it("always gets its pack", async () => {
    for (let i = 0; i < 200; i += 1) {
      expect(isLook(await ask(await player(), { seed: `look-${i}` }))).toBe(false);
    }
  });

  it("opens the pack that's waiting", async () => {
    const { store, look } = await seeing();
    expect(ids(opened(await ask(store, { seed: "old page" })).masks)).toEqual(ids(look.masks));
    expect(await store.getWaitingLook(PLAYER, PACK)).toEqual([]);
    expect(await storedPacks(store)).toBe(0);
  });
});

describe("the log", () => {
  it.each(["keep", "swap"] as const)("has one event for a %s", async (action) => {
    const { store, look } = await seeing();
    const events: EventRow[] = [];
    const logged: GameStore = {
      ...store,
      async appendEvent(event) {
        events.push(event);
      },
    };
    const choice = { action, mask_ids: ids(look.masks) };
    await ask(logged, { canLook: true, choice });
    expect(events.filter((e) => e.type === "pack_choice").map((e) => e.payload)).toEqual([choice]);
  });
});

describe("drawing the masks before their colors", () => {
  it("still makes a second copy of a new mask rare", async () => {
    let commons = 0;
    let twins = 0;
    for (let i = 0; i < 1_500; i += 1) {
      const store = await player([]);
      const [a, b] = opened(await ask(store, { seed: `twins-${i}` })).masks;
      if (a.rarity !== "COMMON" || b.rarity !== "COMMON") continue;
      commons += 1;
      if (a.mask_id !== b.mask_id) continue;
      twins += 1;
      expect([a.is_new, b.is_new]).toEqual([true, false]);
    }
    // 0.2 against five others at 1 is 4%. Without counting the first pick it would be 17%.
    expect(twins / commons).toBeGreaterThan(0.015);
    expect(twins / commons).toBeLessThan(0.07);
  });
});
