import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LOOK_WAITING, PACK_UNITS_PER_PACK, PACK_UNIT_SECONDS } from "../lib/constants";
import type { RegionKey } from "../lib/exploration/regions";
import type { PackActor } from "../lib/packs/service";
import type { PackAnswer } from "../lib/types";
import { TEST_DATABASE_URL, together } from "./overlap";

const PACK_ID = "free_daily_v1";
const [MIRU, HUNA] = ["3", "7"];

describe.skipIf(!TEST_DATABASE_URL)("exploring, with a real database", () => {
  let prisma: PrismaClient;
  let isLook: (typeof import("../lib/packs/look"))["isLook"];
  let allies: (typeof import("../lib/story/milestones"))["ALLIES"];
  let villager: (typeof import("./explorers"))["villager"];
  let engine: typeof import("../lib/engine");
  let service: typeof import("../lib/packs/service");
  let chooseRegion: (typeof import("../lib/exploration/chooseRegion"))["chooseRegion"];
  let createPrismaStore: (typeof import("../lib/store/prismaStore"))["createPrismaStore"];

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ isLook } = await import("../lib/packs/look"));
    ({ ALLIES: allies } = await import("../lib/story/milestones"));
    ({ villager } = await import("./explorers"));
    engine = await import("../lib/engine");
    service = await import("../lib/packs/service");
    ({ chooseRegion } = await import("../lib/exploration/chooseRegion"));
    ({ createPrismaStore } = await import("../lib/store/prismaStore"));
  });

  afterAll(() => prisma.$disconnect());

  type Row = Partial<Prisma.UserPackProgressUncheckedCreateInput>;

  /** Who asks, by the id their data has. */
  const actors = new Map<string, PackActor>();

  /** Someone in Ga-Wahi who only misses the blue Miru, with three packs. An ally of everyone. */
  async function player(row: Row = {}, { wears = "13", isGuest = true } = {}) {
    const id = `exploring-${randomUUID()}`;
    // The id an account signs in with isn't the one its data has.
    const clerkId = isGuest ? null : `clerk-${id}`;
    actors.set(id, { isGuest, userId: clerkId ?? id });
    await prisma.user.create({
      data: {
        id,
        clerkId,
        packs: {
          create: {
            packId: PACK_ID,
            fractionalUnits: 3 * PACK_UNITS_PER_PACK,
            exploring: "ga",
            ...row,
          },
        },
        masks: {
          create: [
            ...villager("ga", [MIRU]).map(({ mask_id, unlocked_colors }) => ({
              maskId: mask_id,
              ownedCount: 1,
              level: 5,
              unlockedColors: unlocked_colors,
            })),
            { maskId: "13", ownedCount: 1, unlockedColors: ["gold"] },
          ],
        },
        company: {
          create: [{ character: "you", maskId: wears, color: wears === "13" ? "gold" : "blue" }],
        },
        story: { create: allies.map(({ key }) => ({ key, reachedAt: new Date() })) },
      },
    });
    return id;
  }

  const rowOf = (userId: string) => prisma.userPackProgress.findFirstOrThrow({ where: { userId } });
  const change = (userId: string, data: Prisma.UserPackProgressUpdateManyMutationInput) =>
    prisma.userPackProgress.updateMany({ where: { userId }, data });
  const shown = (answer: PackAnswer) => {
    if (isLook(answer)) throw new Error("expected an opened pack, got a look");
    return answer.masks.map((m) => [m.mask_id, m.color, m.is_new, m.essence_awarded]);
  };

  type Send = (tx: Prisma.TransactionClient, userId: string, clientRequestId: string) => Promise<PackAnswer>;
  const open: Send = (tx, userId, clientRequestId) =>
    service.openPackPayload(tx, actors.get(userId)!, { packId: PACK_ID, clientRequestId });
  const call: Send = (tx, userId, clientRequestId) =>
    service.openTimePayload(tx, actors.get(userId)!, { clientRequestId });
  const FLOWS: [string, Send, number][] = [
    ["a stored pack", open, 2],
    ["a pack called forward", call, 3],
  ];

  describe.each(FLOWS)("%s", (_, send, left) => {
    it("answers a repeated request with the same pack, after traveling too", async () => {
      const userId = await player();
      const id = randomUUID();
      const first = await prisma.$transaction((tx) => send(tx, userId, id));
      await change(userId, { exploring: null });
      const second = await prisma.$transaction((tx) => send(tx, userId, id));
      expect(shown(second)).toEqual(shown(first));
      expect(await prisma.packOpen.count({ where: { userId } })).toBe(1);
      const { fractionalUnits, exploring } = await rowOf(userId);
      expect([fractionalUnits, exploring]).toEqual([left * PACK_UNITS_PER_PACK, null]);
    });

    it("costs nothing when it fails after the draw", async () => {
      const userId = await player(
        send === open ? { waitingLook: [HUNA, MIRU], waitingColors: ["7:", "3:blue"] } : {},
      );
      const before = await rowOf(userId);
      const masks = () => prisma.userMask.findMany({ where: { userId }, orderBy: { maskId: "asc" } });
      // A first visit writes down a few things of its own, so compare what a pack can change.
      const counts = async () => (await masks()).map((m) => [m.maskId, m.ownedCount, m.essence, m.unlockedColors]);
      const owned = await counts();
      const id = randomUUID();
      await expect(
        prisma.$transaction(async (tx) => {
          await send(tx, userId, id);
          throw new Error("the connection broke");
        }),
      ).rejects.toThrow("the connection broke");
      expect(await rowOf(userId)).toEqual(before);
      expect(await counts()).toEqual(owned);

      const answer = await prisma.$transaction((tx) => send(tx, userId, id));
      if (send === open) expect(shown(answer)[1].slice(0, 2)).toEqual([MIRU, "blue"]);
      expect((await rowOf(userId)).fractionalUnits).toBe(left * PACK_UNITS_PER_PACK);
    });

    it("clears promises left by old code, and keeps the destination", async () => {
      const userId = await player({ waitingLook: [], waitingColors: ["7:", "3:blue"] });
      await prisma.$transaction((tx) => send(tx, userId, randomUUID()));
      expect(await rowOf(userId)).toMatchObject({ waitingLook: [], waitingColors: [], exploring: "ga" });
    });
  });

  it("promises nothing to a look old code saved over an earlier one", async () => {
    const colors: string[] = [];
    for (let i = 0; i < 30; i += 1) {
      const userId = await player({ waitingLook: [HUNA, "1"], waitingColors: ["7:", "1:blue"] });
      await change(userId, { waitingLook: [HUNA, MIRU] });
      const answer = await prisma.$transaction(async (tx) => {
        const store = createPrismaStore(tx);
        const user = await store.getOrCreateUser(true, userId);
        return engine.openPackForUser(user, PACK_ID, { seed: `old-${i}` }, store);
      });
      colors.push(String(shown(answer)[1][1]));
      expect(await rowOf(userId)).toMatchObject({ waitingLook: [], waitingColors: [] });
    }
    expect(Array.from(new Set(colors)).sort()).toEqual(["blue", "standard"]);
  });

  it("leaves a waiting look and its promises alone when time is called forward", async () => {
    const look = { waitingLook: [HUNA, MIRU], waitingColors: ["7:", "3:blue"] };
    const userId = await player(look);
    await prisma.$transaction((tx) => call(tx, userId, randomUUID()));
    expect(await rowOf(userId)).toMatchObject(look);
  });

  it("writes nothing when there is no promise to clear", async () => {
    const versionOf = async (userId: string) =>
      (await prisma.$queryRaw<{ xmin: string }[]>`
        SELECT xmin::text AS xmin FROM "UserPackProgress" WHERE "userId" = ${userId}
      `)[0].xmin;
    const clear = (userId: string) => createPrismaStore(prisma).clearStrayPromises(userId, PACK_ID);
    const rows: Row[] = [{}, { waitingLook: [HUNA, MIRU], waitingColors: ["7:", "3:blue"] }];
    for (const row of rows) {
      const userId = await player(row);
      const before = await versionOf(userId);
      await clear(userId);
      expect(await versionOf(userId)).toBe(before);
    }
    const userId = await player({ waitingColors: ["7:", "3:blue"] });
    const before = await versionOf(userId);
    await clear(userId);
    expect(await versionOf(userId)).not.toBe(before);
  });

  it("keeps the destination, the look and its promises when the timer is saved", async () => {
    const kept = { exploring: "ga", waitingLook: [HUNA, MIRU], waitingColors: ["7:", "3:blue"] };
    const userId = await player({
      ...kept,
      fractionalUnits: 0,
      lastUnitTs: new Date(Date.now() - 2 * PACK_UNIT_SECONDS * 1000),
    });
    await engine.packStatus(true, userId, PACK_ID);
    const row = await rowOf(userId);
    expect(row.fractionalUnits).toBeGreaterThan(0);
    expect(row).toMatchObject(kept);
  });

  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("traveling while something else happens, by %s", (_who, isGuest) => {
    const travel = (id: string, region: RegionKey | null) => {
      const { userId } = actors.get(id)!;
      return chooseRegion(isGuest, userId, region);
    };
    const colorsIn = {
      ga: ["perriwinkle", "blue", "standard", "gold"],
      ta: ["orange", "red", "standard", "gold"],
    };

    it.each(FLOWS)("finds %s wholly in the region that came first", async (_, send, left) => {
      const found = { ga: [] as string[], ta: [] as string[] };
      for (let i = 0; i < 8; i += 1) {
        const userId = await player({}, { isGuest });
        // What a first visit writes down takes the lock too, and the open mustn't wait there.
        const actor = actors.get(userId)!;
        await engine.mePayload(actor.isGuest, actor.userId);
        const opening = () => prisma.$transaction((tx) => send(tx, userId, randomUUID()));
        const traveling = () => travel(userId, "ta");
        const first = i % 2 === 0 ? "ga" : "ta";
        const answer =
          first === "ga"
            ? (await together(prisma, userId, opening, traveling))[0]
            : (await together(prisma, userId, traveling, opening))[1];
        const colors = shown(answer).map(([, color]) => String(color));
        colors.forEach((color) => expect(colorsIn[first]).toContain(color));
        found[first].push(...colors);
        const row = await rowOf(userId);
        expect([row.exploring, row.fractionalUnits]).toEqual(["ta", left * PACK_UNITS_PER_PACK]);
      }
      expect([found.ga.length, found.ta.length]).toEqual([8, 8]);
    });

    it("ends where the second of two goes", async () => {
      const userId = await player({}, { isGuest });
      const answers = await together(
        prisma,
        userId,
        () => travel(userId, "ta"),
        () => travel(userId, null),
      );
      expect(answers).toEqual(["ta", null]);
      expect((await rowOf(userId)).exploring).toBeNull();
    });

    it("has to wait when the open before it turned into a look", async () => {
      // Half of all packs do.
      for (let i = 0; i < 40; i += 1) {
        const userId = await player({}, { wears: "5", isGuest });
        const looking = () =>
          prisma.$transaction((tx) =>
            service.openPackPayload(
              tx,
              actors.get(userId)!,
              { packId: PACK_ID, clientRequestId: randomUUID(), canLook: true },
            ),
          );
        const traveling = () => travel(userId, "ta").catch((err: unknown) => err);
        const [answer, traveled] = await together(prisma, userId, looking, traveling);
        if (!isLook(answer)) continue;
        expect(traveled).toMatchObject({ statusCode: 409, extra: { code: LOOK_WAITING } });
        const row = await rowOf(userId);
        expect(row.exploring).toBe("ga");
        expect(row.waitingLook).toEqual(answer.look.masks.map((m) => m.mask_id));
        return;
      }
      throw new Error("no look came");
    });
  });
});
