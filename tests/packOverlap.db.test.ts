import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PACK_NOT_READY, PACK_UNITS_PER_PACK } from "../lib/constants";

// Needs real transactions, so it only runs with a local throwaway Postgres.
// See "Testing" in README.md.
const url = process.env.TEST_DATABASE_URL;
if (url && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname)) {
  throw new Error("TEST_DATABASE_URL must point at this computer");
}

const actor = vi.hoisted(() => ({ userId: "", isGuest: true, setCookie: false }));
vi.mock("../lib/auth", () => ({
  getUserId: async () => ({ ...actor }),
  getOrCreateUserId: async () => ({ ...actor }),
  setGuestCookie: () => {},
}));

const PACK_ID = "free_daily_v1";
const TUTORIAL_KEY = "overlap_test";

type Hold = (tx: Prisma.TransactionClient) => Promise<unknown>;

describe.skipIf(!url)("two overlapping requests for one pack", () => {
  let prisma: PrismaClient;
  let postPack: (req: Request) => Promise<Response>;
  let postStarterPack: (req: Request) => Promise<Response>;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ POST: postPack } = await import("../app/api/packs/open/route"));
    ({ POST: postStarterPack } = await import(
      "../app/api/tutorial/open-starter-pack/route"
    ));
  });

  afterAll(() => prisma.$disconnect());

  async function newPlayer(isGuest: boolean, units: number) {
    const id = `overlap-${randomUUID()}`;
    Object.assign(actor, { userId: id, isGuest });
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : id,
        packs: { create: { packId: PACK_ID, fractionalUnits: units } },
        tutorialProgress: {
          create: { tutorialKey: TUTORIAL_KEY, currentStep: "OPEN_STARTER_PACK" },
        },
      },
    });
    return id;
  }

  const post = (handler: (req: Request) => Promise<Response>, body: unknown) =>
    handler(
      new Request("http://localhost/", { method: "POST", body: JSON.stringify(body) }),
    ).then(async (res) => ({ status: res.status, body: await res.json() }));

  const openPack = (requestId: string) =>
    post((req) => postPack(req), { pack_id: PACK_ID, client_request_id: requestId });
  const openStarterPack = () =>
    post((req) => postStarterPack(req), { tutorialKey: TUTORIAL_KEY });

  async function untilWaiting(count: number) {
    await vi.waitFor(
      async () => {
        const [{ waiting }] = await prisma.$queryRaw<[{ waiting: number }]>`
          SELECT count(*)::int AS waiting FROM pg_stat_activity
          WHERE datname = current_database() AND wait_event_type = 'Lock'
        `;
        expect(waiting).toBe(count);
      },
      { timeout: 3_000, interval: 10 },
    );
  }

  // Stops the first request where it saves a drawn mask. Any later and it has updated
  // the pack progress, which getOrCreateUser makes the second one wait for.
  const holdDraw: Hold = (tx) => tx.$executeRaw`LOCK TABLE "UserMask" IN SHARE MODE`;

  /** Sends the second request while `hold` keeps the first from finishing. */
  async function overlap<T>(
    send: () => Promise<T>,
    hold: Hold = holdDraw,
  ): Promise<[T, T]> {
    let answers: Array<Promise<T>> = [];
    await prisma.$transaction(async (tx) => {
      await hold(tx);
      const first = send();
      await untilWaiting(1);
      answers = [first, send()];
      await untilWaiting(2);
    });
    return Promise.all(answers) as Promise<[T, T]>;
  }

  const saved = async (userId: string) => ({
    opens: await prisma.packOpen.count({ where: { userId } }),
    pulls: await prisma.packOpenPull.count({ where: { packOpen: { userId } } }),
    masks: (await prisma.userMask.findMany({ where: { userId } })).reduce(
      (sum, mask) => sum + mask.ownedCount,
      0,
    ),
    units: (await prisma.userPackProgress.findFirstOrThrow({ where: { userId } }))
      .fractionalUnits,
  });

  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("from %s", (_, isGuest) => {
    it("open one normal pack and both show it", async () => {
      const userId = await newPlayer(isGuest, 2 * PACK_UNITS_PER_PACK);
      const requestId = randomUUID();
      const [first, second] = await overlap(() => openPack(requestId));

      expect(first.status).toBe(200);
      expect(first.body.masks).toHaveLength(2);
      expect(second).toEqual(first);
      expect(await saved(userId)).toEqual({
        opens: 1,
        pulls: 2,
        masks: 2,
        units: PACK_UNITS_PER_PACK,
      });
    });

    it("open one starter pack and both show it", async () => {
      const userId = await newPlayer(isGuest, PACK_UNITS_PER_PACK);
      const [first, second] = await overlap(openStarterPack);

      expect(first.status).toBe(200);
      expect(first.body.results.masks).toHaveLength(2);
      expect(second).toEqual(first);
      expect(await saved(userId)).toEqual({
        opens: 1,
        pulls: 2,
        masks: 2,
        units: PACK_UNITS_PER_PACK,
      });
    });
  });

  it("open one starter pack even before the tutorial has any progress", async () => {
    const userId = await newPlayer(true, PACK_UNITS_PER_PACK);
    await prisma.tutorialProgress.deleteMany({ where: { userId } });
    const [first, second] = await overlap(openStarterPack);

    expect(first.status).toBe(200);
    expect(second).toEqual(first);
    expect(await saved(userId)).toMatchObject({ opens: 1, pulls: 2, masks: 2 });
  });

  it("leave nothing behind when neither can open a pack", async () => {
    const userId = await newPlayer(true, 0);
    const requestId = randomUUID();
    const answers = await overlap(
      () => openPack(requestId),
      // Stops the first request between claiming its id and finding no pack ready.
      (tx) => tx.$queryRaw`
        SELECT 1 FROM "UserPackProgress" WHERE "userId" = ${userId} FOR UPDATE
      `,
    );

    for (const { status, body } of answers) {
      expect({ status, code: body.code }).toEqual({ status: 400, code: PACK_NOT_READY });
    }
    expect(await saved(userId)).toEqual({ opens: 0, pulls: 0, masks: 0, units: 0 });

    // The id is free again, so the same request works once there is a pack.
    await prisma.userPackProgress.updateMany({
      where: { userId },
      data: { fractionalUnits: PACK_UNITS_PER_PACK },
    });
    expect((await openPack(requestId)).status).toBe(200);
  });

  it("are not rate limited, unlike a second pack straight after", async () => {
    const userId = await newPlayer(true, 2 * PACK_UNITS_PER_PACK);
    const requestId = randomUUID();
    const first = await openPack(requestId);

    expect((await openPack(randomUUID())).status).toBe(429);
    expect(await openPack(requestId)).toEqual(first);
    expect(await saved(userId)).toMatchObject({ opens: 1, units: PACK_UNITS_PER_PACK });
  });
});
