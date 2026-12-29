import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LOOK_GONE, LOOK_GONE_LINE } from "../lib/constants";
import type { GameStore } from "../lib/store/gameStore";
import type { LookAction } from "../lib/types";
import { PACK, PLAYER, owned, playerWith, setPacks, storedPacks } from "./fakePlayer";

// The route with everything behind it, on a store in memory and two fake tables. Requests
// that overlap need real locks: see packLook.db.test.ts.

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
        const added = { ...row, id: `open-${Math.random()}`, createdAt: new Date(), pulls: [] };
        db.opens.push(added);
        return [added];
      },
      async findFirst({ where }: Row) {
        return db.opens.find((o) => o.id !== where.id.not && o.createdAt > where.createdAt.gt);
      },
      async findUniqueOrThrow({ where }: Row) {
        return byKey(where.userId_clientRequestId);
      },
      async update({ where, data }: Row) {
        Object.assign(db.opens.find((o) => o.id === where.id)!, data);
      },
      async delete({ where }: Row) {
        db.opens = db.opens.filter((o) => o.id !== where.id);
      },
    },
    packOpenPull: {
      async createMany({ data }: Row) {
        data.forEach((pull: Row) =>
          db.opens.find((o) => o.id === pull.packOpenId)!.pulls.push(pull),
        );
      },
    },
  };
  return {
    prisma: {
      async $transaction(work: (client: typeof tx) => Promise<unknown>) {
        const before = [...db.opens];
        try {
          return await work(tx);
        } catch (err) {
          db.opens = before;
          throw err;
        }
      },
    },
  };
});

import { POST } from "../app/api/packs/open/route";

const send = async (body: Row) => {
  const res = await POST(
    new Request("http://localhost/", {
      method: "POST",
      body: JSON.stringify({ pack_id: PACK, ...body }),
    }),
  );
  return { status: res.status, body: await res.json() };
};

/** Kopaka in a level 5 Akaku, so half of all packs give a look. */
async function newPlayer(): Promise<GameStore> {
  db.opens = [];
  db.store = await playerWith([owned("5", { level: 5, unlocked_colors: ["white"] })], 2);
  return db.store;
}

/** Asks as new players until one gets a look. */
async function seeing() {
  for (let i = 0; i < 200; i += 1) {
    const store = await newPlayer();
    const id = randomUUID();
    const answer = await send({ client_request_id: id, can_look: true });
    const { look } = answer.body;
    if (!look) continue;
    const mask_ids: string[] = look.masks.map((m: Row) => m.mask_id);
    const choose = (action: LookAction, requestId = id) =>
      send({ client_request_id: requestId, can_look: true, choice: { action, mask_ids } });
    return { store, look, mask_ids, choose };
  }
  throw new Error("no look came");
}

/** As if the packs opened so far were opened a while ago, past the rate limit. */
const later = () => db.opens.forEach((o) => (o.createdAt = new Date(0)));

describe("POST /api/packs/open with an Akaku", () => {
  beforeEach(async () => {
    // The route logs each refusal.
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "log").mockImplementation(() => {});
    await newPlayer();
  });

  it("can answer with a look, which spends no pack and uses up no request", async () => {
    const { store, mask_ids } = await seeing();
    expect(mask_ids).toHaveLength(2);
    expect(await storedPacks(store)).toBe(2);
    expect(db.opens).toEqual([]);
  });

  it("gives the same look to a new request", async () => {
    const { look } = await seeing();
    const again = await send({ client_request_id: randomUUID(), can_look: true });
    expect(again).toEqual({ status: 200, body: { look } });
  });

  it("opens the pack that's kept, once however often that's sent", async () => {
    const { store, mask_ids, choose } = await seeing();
    const first = await choose("keep");
    expect(first.status).toBe(200);
    expect(first.body.masks.map((m: Row) => m.mask_id)).toEqual(mask_ids);
    expect(await choose("keep")).toEqual(first);
    // Whatever comes with it, a request that opened a pack always shows that pack.
    expect(await choose("swap")).toEqual(first);
    expect(await storedPacks(store)).toBe(1);
    expect(db.opens.map((o) => o.pulls.length)).toEqual([2]);
  });

  it("shows the same new pack each time a swap is sent", async () => {
    const { store, choose } = await seeing();
    const first = await choose("swap");
    expect(first.status).toBe(200);
    expect(await choose("swap")).toEqual(first);
    expect(await storedPacks(store)).toBe(1);
    expect(db.opens).toHaveLength(1);
  });

  it.each(["keep", "swap"] as const)("opens nothing if that pack is gone (%s)", async (action) => {
    const { store, choose } = await seeing();
    await choose("keep");
    later();
    const { status, body } = await choose(action, randomUUID());
    expect({ status, error: body.error, code: body.code }).toEqual({
      status: 409,
      error: LOOK_GONE_LINE,
      code: LOOK_GONE,
    });
    expect(await storedPacks(store)).toBe(1);
    expect(db.opens).toHaveLength(1);
  });

  it("never gives a look to a page that didn't ask for one", async () => {
    for (let i = 0; i < 60; i += 1) {
      await newPlayer();
      expect((await send({ client_request_id: randomUUID() })).body.masks).toHaveLength(2);
    }
  });

  it("refuses a choice it doesn't know", async () => {
    const { store, mask_ids } = await seeing();
    const choice = { action: "both", mask_ids };
    const { status } = await send({ client_request_id: randomUUID(), can_look: true, choice });
    expect(status).toBe(400);
    expect(await storedPacks(store)).toBe(2);
    expect(await store.getWaitingLook(PLAYER, PACK)).toEqual(mask_ids);
  });

  it("still says when no pack is ready", async () => {
    await setPacks(db.store, 0);
    const { status, body } = await send({ client_request_id: randomUUID(), can_look: true });
    expect({ status, code: body.code }).toEqual({ status: 400, code: "PACK_NOT_READY" });
    expect(db.opens).toEqual([]);
  });
});
