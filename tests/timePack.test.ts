import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../app/api/packs/time/route";
import { wearMask } from "../lib/company/wear";
import { NO_TIME, PITY_THRESHOLD } from "../lib/constants";
import { openTimePackForUser, packStatus } from "../lib/engine";
import type { GameStore } from "../lib/store/gameStore";
import type { UserMask } from "../lib/types";
import { PACK, PLAYER, owned, playerWith, storedPacks } from "./fakePlayer";

vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

const HOUR = 3_600_000;
const vahi = (level = 1) => owned("13", { level, unlocked_colors: ["gold"], equipped_color: "gold" });
const seeds = (count: number) => Array.from({ length: count }, (_, i) => `s${i}`);
const refused = { statusCode: 400, extra: { code: NO_TIME } };

const wear = (store: GameStore, maskId: string | null) =>
  wearMask(true, PLAYER, { character: "you", maskId, confirmPackLoss: true }, store);
const call = async (store: GameStore, seed = "s0") =>
  openTimePackForUser(await store.getOrCreateUser(true, PLAYER), { seed }, store);
const status = (store: GameStore) => packStatus(true, PLAYER, PACK, store);
const progress = async (store: GameStore) => ({ ...(await store.getUserPackProgress(PLAYER, PACK))! });

/** Someone wearing Vahi, with that many packs stored. */
async function wearing(more: UserMask[] = [], { level = 1, packs = 0 } = {}) {
  const store = await playerWith([vahi(level), ...more], packs);
  await wear(store, "13");
  return store;
}

describe("calling time forward", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-29T12:00:00.000Z") });
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const later = (hours: number) => vi.setSystemTime(Date.now() + hours * HOUR);

  it("opens a pack of two, and says when the use returns", async () => {
    const store = await wearing();
    expect((await status(store)).time_calls).toEqual({ left: 1, next_in_seconds: null });
    expect((await call(store)).masks).toHaveLength(2);
    expect((await status(store)).time_calls).toEqual({ left: 0, next_in_seconds: 20 * 3600 });
  });

  it("only works with a use left, and never spends anything when it doesn't", async () => {
    const store = await wearing([], { level: 1 });
    await store.upsertUserMask({ ...vahi(1), essence: -100_000 });
    await call(store);
    const before = JSON.stringify(await store.getUserMasks(PLAYER));
    later(19.9);
    await expect(call(store)).rejects.toMatchObject(refused);
    expect(JSON.stringify(await store.getUserMasks(PLAYER))).toBe(before);
    later(0.1);
    expect((await call(store)).masks).toHaveLength(2);
  });

  it("has as many uses as Vahi has levels", async () => {
    const store = await wearing([], { level: 3 });
    for (const left of [2, 1, 0]) {
      await call(store);
      expect((await status(store)).time_calls?.left).toBe(left);
    }
    await expect(call(store)).rejects.toMatchObject(refused);
  });

  it("needs Vahi on, and wearing it again doesn't bring a use back", async () => {
    const store = await wearing([owned("7")]);
    await wear(store, "7");
    expect((await status(store)).time_calls).toBeNull();
    await expect(call(store)).rejects.toMatchObject(refused);

    await wear(store, "13");
    await call(store);
    await wear(store, null);
    await wear(store, "13");
    expect((await status(store)).time_calls?.left).toBe(0);
    await expect(call(store)).rejects.toMatchObject(refused);
  });

  it.each([0, 3])("leaves the timer and storage alone with %i packs stored", async (packs) => {
    const store = await wearing([], { packs });
    const { pity_counter: _, ...before } = await progress(store);
    await call(store);
    expect(await progress(store)).toMatchObject(before);
    expect(await storedPacks(store)).toBe(packs);
  });

  it("counts toward the Rare that's due, and brings it", async () => {
    for (const seed of seeds(40)) {
      const store = await wearing();
      await store.upsertUserPackProgress({ ...(await progress(store)), pity_counter: PITY_THRESHOLD });
      const { masks, pity_counter } = await call(store, seed);
      expect(masks[0].rarity).not.toBe("COMMON");
      expect(pity_counter).toBe(0);
      expect((await progress(store)).pity_counter).toBe(0);
    }
    const counts = await Promise.all(
      seeds(20).map(async (seed) => {
        const store = await wearing();
        const { masks, pity_counter } = await call(store, seed);
        const common = masks.every((mask) => mask.rarity === "COMMON");
        return pity_counter === (common ? 1 : 0);
      }),
    );
    expect(counts).not.toContain(false);
  });

  it("can't be looked into, and leaves a pack that waits for a choice alone", async () => {
    for (const seed of seeds(30)) {
      // Kopaka's Akaku sees into half of all packs.
      const store = await wearing([owned("5", { level: 5, unlocked_colors: ["white"] })], { packs: 1 });
      await store.saveWaitingLook(PLAYER, PACK, ["7", "3"]);
      expect((await call(store, seed)).masks).toHaveLength(2);
      expect(await store.getWaitingLook(PLAYER, PACK)).toEqual(["7", "3"]);
      expect(await storedPacks(store)).toBe(1);
    }
  });

  it("is drawn with your friends' powers, as your own place is Vahi's", async () => {
    // Lewa in his own Miru at level 5: half as much protodermis again.
    const miru = owned("3", { level: 5, unlocked_colors: ["green"], equipped_color: "green" });
    for (const seed of seeds(60)) {
      const store = await wearing([miru]);
      const again = (await call(store, seed)).masks.find((mask) => !mask.is_new);
      if (!again) continue;
      expect(again.essence_awarded).toBe(150);
      return;
    }
    throw new Error("no seed gives a duplicate");
  });
});

// The route, on the same store and a fake table of opened packs.

type Row = Record<string, any>;
const db = vi.hoisted(() => ({ store: null as any, opens: [] as Row[] }));

vi.mock("../lib/auth", () => ({ getUserId: async () => ({ userId: "player", isGuest: true }) }));
vi.mock("../lib/store/prismaStore", () => ({
  prismaStore: null,
  createPrismaStore: () => db.store,
}));
vi.mock("../lib/db/prisma", () => {
  const byKey = ({ userId, clientRequestId }: Row) =>
    db.opens.find((o) => o.userId === userId && o.clientRequestId === clientRequestId);
  const tx = {
    packOpen: {
      async createManyAndReturn({ data: [row] }: Row) {
        if (byKey(row)) return [];
        const added = { ...row, id: `open-${db.opens.length}`, pulls: [] };
        db.opens.push(added);
        return [added];
      },
      async findUniqueOrThrow({ where }: Row) {
        return byKey(where.userId_clientRequestId);
      },
      async update({ where, data }: Row) {
        Object.assign(db.opens.find((o) => o.id === where.id)!, data);
      },
    },
    packOpenPull: {
      async createMany({ data }: Row) {
        data.forEach((pull: Row) => db.opens.find((o) => o.id === pull.packOpenId)!.pulls.push(pull));
      },
    },
  };
  return { prisma: { $transaction: (work: (client: typeof tx) => unknown) => work(tx) } };
});

describe("POST /api/packs/time", () => {
  const send = async (body: unknown) => {
    const res = await POST(
      new Request("http://localhost/", { method: "POST", body: JSON.stringify(body) }),
    );
    return { status: res.status, body: await res.json() };
  };
  const shown = ({ body }: Awaited<ReturnType<typeof send>>) =>
    body.masks.map((m: Row) => [m.mask_id, m.color, m.is_new, m.final_level_after]);

  it("answers a repeated request with the same pack, even with Vahi off since", async () => {
    db.opens = [];
    db.store = await wearing();
    const client_request_id = randomUUID();
    const first = await send({ client_request_id });
    expect(first.status).toBe(200);
    await wear(db.store, null);
    const second = await send({ client_request_id });
    expect(second.status).toBe(200);
    expect(shown(second)).toEqual(shown(first));
    expect(db.opens.map((open) => open.packId)).toEqual(["time_pack_v1"]);
  });

  it("says so when time can't be called", async () => {
    db.store = await playerWith([vahi()]);
    await wear(db.store, null);
    const { status: code, body } = await send({ client_request_id: randomUUID() });
    expect(code).toBe(400);
    expect(body).toMatchObject({ code: NO_TIME, error: "Only Vahi can call time forward." });
  });

  it("takes nothing but a request id", async () => {
    db.store = await wearing();
    expect((await send({})).status).toBe(400);
    expect((await send({ client_request_id: "gift:level:7:5" })).status).toBe(400);
  });
});
