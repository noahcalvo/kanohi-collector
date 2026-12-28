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
