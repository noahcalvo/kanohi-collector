import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameStore } from "../lib/store/gameStore";
import { SHRINE } from "../lib/story/shrine";
import { syncStory } from "../lib/story/sync";
import { PLAYER, owned, playerWith, setPacks } from "./fakePlayer";

const who = vi.hoisted(() => ({ userId: null as string | null, store: null as unknown }));
vi.mock("../lib/auth", () => ({
  getUserId: async () => ({ userId: who.userId, isGuest: true }),
}));
vi.mock("../lib/store/prismaStore", () => ({
  get prismaStore() {
    return who.store;
  },
}));
vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

const send = async (post: (req: Request) => Promise<Response>, body: unknown) => {
  const res = await post(
    new Request("http://localhost/", { method: "POST", body: JSON.stringify(body) }),
  );
  return { status: res.status, body: await res.json() };
};

describe("company routes", () => {
  let store: GameStore;

  beforeEach(async () => {
    store = await playerWith([owned("1", { unlocked_colors: ["red", "standard"] })]);
    Object.assign(who, { userId: PLAYER, store });
  });

  const wear = async (character: string, body: unknown) => {
    const { POST } = await import("../app/api/company/[character]/wear/route");
    return send((req) => POST(req, { params: { character } }), body);
  };
  const seen = async (body: unknown) => {
    const { POST } = await import("../app/api/story/seen/route");
    return send(POST, body);
  };

  it("changes a mask and answers with the company", async () => {
    const { status, body } = await wear("you", { mask_id: "1" });
    expect(status).toBe(200);
    expect(body).toEqual({
      company: [
        { character: "you", worn: { mask_id: "1", color: "standard" } },
        { character: "tahu", worn: { mask_id: "1", color: "red" } },
      ],
    });
  });

  it("refuses a gray copy of a red-only mask, even if the client omits the color", async () => {
    await store.upsertUserMask(owned("1", { unlocked_colors: ["red"], equipped_color: "red" }));
    expect((await wear("you", { mask_id: "1", color: "standard" })).status).toBe(400);
    expect((await wear("you", { mask_id: "1" })).status).toBe(409);
  });

  it("says why it can't", async () => {
    // Tahu is named once his arrival has been shown.
    await syncStory(PLAYER, store);
    await store.markStorySeen(PLAYER, ["joined:tahu"], new Date());
    expect(await wear("you", { mask_id: "1", color: "red" })).toMatchObject({
      status: 409,
      body: { error: "Tahu is wearing the red one." },
    });
    expect((await wear("takua", { mask_id: "1" })).status).toBe(400);
    expect((await wear("you", {})).status).toBe(400);
    who.userId = null;
    expect((await wear("you", { mask_id: "1" })).status).toBe(401);
  });

  it("awards sound only for both switches and only once across concurrent requests", async () => {
    const { POST } = await import("../app/api/story/sound/route");
    const both = { music: true, effects: true };
    for (const body of [{ music: false, effects: true }, { music: true, effects: false }, {}]) {
      expect((await send(POST, body)).status).toBe(400);
    }
    who.userId = null;
    expect((await send(POST, both)).status).toBe(401);
    who.userId = PLAYER;
    expect(await store.getStoryEntries(PLAYER)).toEqual([]);
    const answers = await Promise.all([send(POST, both), send(POST, both)]);
    expect(answers.map(({ body }) => body.awarded).sort()).toEqual([false, true]);
    expect(await store.getStoryEntries(PLAYER)).toMatchObject([{ key: "sound", gift_opened_at: null }]);
  });

  it("marks scenes as seen", async () => {
    await wear("you", { mask_id: "1" });
    expect(await seen({ keys: ["joined:tahu"] })).toEqual({ status: 200, body: { ok: true } });
    expect((await store.getStoryEntries(PLAYER))[0].seen_at).toBeInstanceOf(Date);
    expect((await seen({ keys: Array(101).fill("light") })).status).toBe(400);
    who.userId = null;
    expect((await seen({ keys: ["joined:tahu"] })).status).toBe(401);
  });

  describe("for saved sets", () => {
    const save = async (place: string) => {
      const { POST } = await import("../app/api/company/sets/[place]/route");
      return send((req) => POST(req, { params: { place } }), undefined);
    };
    const wearSet = async (place: string, body: unknown = {}) => {
      const { POST } = await import("../app/api/company/sets/[place]/wear/route");
      return send((req) => POST(req, { params: { place } }), body);
    };

    beforeEach(async () => {
      await syncStory(PLAYER, store);
      await store.addStoryEntries(PLAYER, [SHRINE], new Date());
    });

    it("save one, and put it back on", async () => {
      expect(await save("2")).toEqual({ status: 200, body: { ok: true } });
      await wear("you", { mask_id: "1" });
      const company = [
        { character: "you", worn: null },
        { character: "tahu", worn: { mask_id: "1", color: "red" } },
      ];
      expect(await wearSet("2")).toEqual({ status: 200, body: { company } });
      expect(await store.getCompany(PLAYER)).toEqual(company);
    });

    it("ask before packs are lost, and do it once that's confirmed", async () => {
      await store.upsertUserMask(owned("3", { unlocked_colors: ["red"] }));
      await wear("tahu", { mask_id: "3" });
      await save("0");
      await wear("tahu", { mask_id: "1" });
      await setPacks(store, 4);
      expect(await wearSet("0")).toMatchObject({
        status: 409,
        body: { code: "PACK_STORAGE_TRIM_CONFIRM", excess_packs: 1 },
      });
      expect((await wearSet("0", { confirm_pack_trim: true })).status).toBe(200);
    });

    it("know only three places", async () => {
      for (const place of ["3", "-1", "00", "1.0", "", "tahu"]) {
        expect((await save(place)).status).toBe(400);
        expect((await wearSet(place)).status).toBe(400);
      }
      // Nothing is saved here.
      expect((await wearSet("1")).status).toBe(400);
    });

    it("need a player", async () => {
      who.userId = null;
      expect((await save("0")).status).toBe(401);
      expect((await wearSet("0")).status).toBe(401);
    });

    it("leave changing one mask as it was", async () => {
      expect((await wear("tahu", { mask_id: "1" })).status).toBe(200);
    });
  });

  it("tells a page from before the switch to reload", async () => {
    const { POST } = await import("../app/api/mask/[mask_id]/equip/route");
    const { status, body } = await send(POST, { slot: "TOA" });
    expect(status).toBe(410);
    expect(body.error).toBe("Kanohi Collector has changed. Reload the page to go on.");
  });
});
