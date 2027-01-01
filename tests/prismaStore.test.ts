import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { createPrismaStore } from "../lib/store/prismaStore";

type Row = {
  id: string;
  clerkId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// Just the calls getOrCreateUser makes. `user.clerkId` is unique across awaits:
// findFirst and create each yield before acting. upsert is atomic only with a
// non-empty update: Prisma 6 otherwise reads then writes, without ON CONFLICT.
function fakeClient() {
  const rows: Row[] = [];
  const byClerkId = (clerkId: string) =>
    rows.find((row) => row.clerkId === clerkId) ?? null;
  const insert = (data: { id: string; clerkId: string }) => {
    if (byClerkId(data.clerkId)) {
      throw new Error("Unique constraint failed on the fields: (`clerkId`)");
    }
    const row = { ...data, createdAt: new Date(), updatedAt: new Date() };
    rows.push(row);
    return row;
  };
  const client = {
    user: {
      async findFirst({ where }: { where: { clerkId: string } }) {
        await Promise.resolve();
        return byClerkId(where.clerkId);
      },
      async create({ data }: { data: { id: string; clerkId: string } }) {
        await Promise.resolve();
        return insert(data);
      },
      async upsert({
        where,
        create,
        update,
      }: {
        where: { clerkId: string };
        create: { id: string; clerkId: string };
        update: { clerkId?: string };
      }) {
        if (Object.keys(update).length === 0) {
          const found = byClerkId(where.clerkId);
          await Promise.resolve();
          return found ?? insert(create);
        }
        return byClerkId(where.clerkId) ?? insert(create);
      },
    },
    userPackProgress: { async createMany() {} },
  };
  return {
    rows,
    client: client as unknown as Parameters<typeof createPrismaStore>[0],
  };
}

describe("getOrCreateUser", () => {
  it("creates one account for concurrent first loads", async () => {
    const { rows, client } = fakeClient();
    const store = createPrismaStore(client);
    const users = await Promise.all(
      [1, 2, 3].map(() => store.getOrCreateUser(false, "clerk-1")),
    );
    expect(rows).toHaveLength(1);
    expect(users.map((user) => user.id)).toEqual(Array(3).fill(rows[0].id));
  });

  // Setting a column that a foreign key could point at, even to the same value, takes a
  // lock that stops every other request from adding rows for this player. A pack open
  // would keep it while waiting for a swap, and the swap would be waiting for it.
  it("sets nothing unique on an account that exists", async () => {
    let update: object = {};
    const client = {
      user: {
        async upsert(args: { update: object }) {
          update = args.update;
          return { id: "ann", clerkId: "clerk-1", createdAt: new Date(), updatedAt: new Date() };
        },
      },
      userPackProgress: { async createMany() {} },
    } as unknown as Parameters<typeof createPrismaStore>[0];
    await createPrismaStore(client).getOrCreateUser(false, "clerk-1");

    const { fields, uniqueFields } = Prisma.dmmf.datamodel.models.find(
      (model) => model.name === "User",
    )!;
    const unique = fields
      .filter((field) => field.isId || field.isUnique)
      .map((field) => field.name)
      .concat(...uniqueFields);
    expect(unique).toContain("clerkId");
    // An empty update would lose ON CONFLICT, so there has to be something.
    expect(Object.keys(update)).not.toHaveLength(0);
    expect(Object.keys(update).filter((name) => unique.includes(name))).toEqual([]);
  });
});

// Before gray had to be found, every mask but a Mythic could be worn in it without a record.
describe("gray on masks from before it had to be found", () => {
  const row = (over: object = {}) => ({
    id: "row",
    userId: "ann",
    maskId: "1",
    ownedCount: 1,
    essence: 0,
    level: 1,
    equippedSlot: "NONE",
    legacyGray: true,
    unlockedColors: ["red"],
    equippedColor: "red",
    lastAcquiredAt: new Date(),
    ...over,
  });
  const storeWith = (saved: object) => {
    const writes: { create: object; update: object }[] = [];
    const client = {
      userMask: {
        findUnique: async () => saved,
        findMany: async () => [saved],
        upsert: async (args: { create: object; update: object }) => void writes.push(args),
      },
    } as unknown as Parameters<typeof createPrismaStore>[0];
    return { store: createPrismaStore(client), writes };
  };
  const colorsOf = async (saved: object) => {
    const { store } = storeWith(saved);
    const one = (await store.getUserMask("ann", "1"))!.unlocked_colors;
    expect((await store.getUserMasks("ann"))[0].unlocked_colors).toEqual(one);
    return one;
  };

  it("is there for an older mask, once", async () => {
    expect(await colorsOf(row())).toEqual(["standard", "red"]);
    expect(await colorsOf(row({ unlockedColors: [] }))).toEqual(["standard"]);
    expect(await colorsOf(row({ unlockedColors: ["red", "standard"] }))).toEqual(["red", "standard"]);
  });

  it("isn't for a new mask, for one you don't own, or for Vahi", async () => {
    expect(await colorsOf(row({ legacyGray: false }))).toEqual(["red"]);
    expect(await colorsOf(row({ ownedCount: 0 }))).toEqual(["red"]);
    expect(await colorsOf(row({ maskId: "13", unlockedColors: ["gold"] }))).toEqual(["gold"]);
  });

  it("is written down with the next save, so it can't be lost", async () => {
    const { store, writes } = storeWith(row());
    await store.upsertUserMask((await store.getUserMask("ann", "1"))!);
    const saved = { legacyGray: false, unlockedColors: ["standard", "red"] };
    expect(writes).toEqual([
      expect.objectContaining({
        create: expect.objectContaining(saved),
        update: expect.objectContaining(saved),
      }),
    ]);
  });
});

describe("createPrismaStore atomically", () => {
  it("opens one transaction, however deep it's called", async () => {
    let opened = 0;
    const tx = { userMask: { findMany: async () => [] } };
    const client = {
      $transaction: async (work: (inner: unknown) => Promise<unknown>) => {
        opened += 1;
        return work(tx);
      },
    } as unknown as Parameters<typeof createPrismaStore>[0];

    const masks = await createPrismaStore(client).atomically((outer) =>
      outer.atomically((inner) => inner.getUserMasks("ann")),
    );
    expect(masks).toEqual([]);
    expect(opened).toBe(1);
  });
});

describe("favorite masks", () => {
  const where = { userId_packId: { userId: "ann", packId: "daily" } };

  // Every other column of that row belongs to a pack open.
  it("reads and saves only their own column", async () => {
    const calls: unknown[] = [];
    const client = {
      userPackProgress: {
        async findUnique(args: unknown) {
          calls.push(args);
          return { favoriteMasks: ["7", "1"] };
        },
        async update(args: unknown) {
          calls.push(args);
        },
      },
    };
    const store = createPrismaStore(client as unknown as Parameters<typeof createPrismaStore>[0]);
    expect(await store.getFavoriteMasks("ann", "daily")).toEqual(["7", "1"]);
    await store.saveFavoriteMasks("ann", "daily", ["7"]);
    expect(calls).toEqual([
      { where, select: { favoriteMasks: true } },
      { where, data: { favoriteMasks: ["7"] } },
    ]);
  });

  it("has none before the player's first pack", async () => {
    const client = { userPackProgress: { findUnique: async () => null } };
    const store = createPrismaStore(client as unknown as Parameters<typeof createPrismaStore>[0]);
    expect(await store.getFavoriteMasks("ann", "daily")).toEqual([]);
  });
});

describe("where a player explores, and what a look promised", () => {
  const where = { userId_packId: { userId: "ann", packId: "daily" } };
  const storeWith = (row: object | null) => {
    const updates: unknown[] = [];
    const client = {
      userPackProgress: {
        findUnique: async () => row,
        update: async (args: unknown) => void updates.push(args),
      },
    } as unknown as Parameters<typeof createPrismaStore>[0];
    return { store: createPrismaStore(client), updates };
  };

  // Every other column of that row belongs to a pack open.
  it("saves only the destination's own column", async () => {
    const { store, updates } = storeWith(null);
    await store.saveExploring("ann", "daily", "ga");
    await store.saveExploring("ann", "daily", null);
    expect(updates).toEqual([
      { where, data: { exploring: "ga" } },
      { where, data: { exploring: null } },
    ]);
  });

  // The timer is saved on every visit, from a copy that knows nothing of these.
  it("leaves the look, its promises, the destination and the favorites out of the timer", async () => {
    const saves: { create: object; update: object }[] = [];
    const client = {
      userPackProgress: { upsert: async (args: (typeof saves)[number]) => void saves.push(args) },
    } as unknown as Parameters<typeof createPrismaStore>[0];
    const at = new Date();
    await createPrismaStore(client).upsertUserPackProgress({
      user_id: "ann",
      pack_id: "daily",
      fractional_units: 5,
      last_unit_ts: at,
      pity_counter: 3,
      last_pack_claim_ts: null,
    });
    const timer = { fractionalUnits: 5, lastUnitTs: at, pityCounter: 3, lastPackClaimTs: null };
    expect(saves).toEqual([
      { where, create: { userId: "ann", packId: "daily", ...timer }, update: timer },
    ]);
  });

  it("clears only promises that no look is waiting for", async () => {
    const calls: unknown[] = [];
    const client = {
      userPackProgress: { updateMany: async (args: unknown) => void calls.push(args) },
    } as unknown as Parameters<typeof createPrismaStore>[0];
    await createPrismaStore(client).clearStrayPromises("ann", "daily");
    expect(calls).toEqual([
      {
        where: {
          userId: "ann",
          packId: "daily",
          waitingLook: { isEmpty: true },
          waitingColors: { isEmpty: false },
        },
        data: { waitingColors: [] },
      },
    ]);
  });

  it("reads the destination as it was saved, and the whole island without one", async () => {
    const read = (row: object | null) => storeWith(row).store.getExploring("ann", "daily");
    expect(await read({ exploring: "a-newer-region" })).toBe("a-newer-region");
    expect(await read({ exploring: null })).toBeNull();
    expect(await read(null)).toBeNull();
  });

  it("saves a look and its promises in one update, and always both", async () => {
    const { store, updates } = storeWith(null);
    await store.saveWaitingLook("ann", "daily", ["3", "7"], ["blue", null]);
    await store.saveWaitingLook("ann", "daily", ["3", "7"]);
    await store.saveWaitingLook("ann", "daily", []);
    expect(updates).toEqual([
      { where, data: { waitingLook: ["3", "7"], waitingColors: ["3:blue", "7:"] } },
      { where, data: { waitingLook: ["3", "7"], waitingColors: [] } },
      { where, data: { waitingLook: [], waitingColors: [] } },
    ]);
  });

  it("reads promises only for the look they were made for", async () => {
    const read = (row: object | null) => storeWith(row).store.getPromisedColors("ann", "daily");
    const waitingLook = ["3", "7"];
    expect(await read({ waitingLook, waitingColors: ["3:blue", "7:"] })).toEqual(["blue", null]);
    // Left by a version that doesn't know the column.
    expect(await read({ waitingLook, waitingColors: ["3:blue", "8:"] })).toEqual([null, null]);
    expect(await read({ waitingLook: [], waitingColors: ["3:blue", "7:"] })).toEqual([]);
    expect(await read({ waitingLook, waitingColors: null })).toEqual([null, null]);
    expect(await read(null)).toEqual([]);
  });
});
