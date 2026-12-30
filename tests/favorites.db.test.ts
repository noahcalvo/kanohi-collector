import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PACK_UNITS_PER_PACK } from "../lib/constants";
import type { OpenResult } from "../lib/types";
import { TEST_DATABASE_URL, together } from "./overlap";

const PACK_ID = "free_daily_v1";
const HAU = "1";
const MIRU = "3";
const HUNA = "7";
const LITTLE_SHOP = "memory:little-shop";

describe.skipIf(!TEST_DATABASE_URL)("favorites in the database", () => {
  let prisma: PrismaClient;
  let mePayload: (typeof import("../lib/engine"))["mePayload"];
  let saveFavorites: (typeof import("../lib/saveFavorites"))["saveFavorites"];
  let openPackPayload: (typeof import("../lib/packs/service"))["openPackPayload"];

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ mePayload } = await import("../lib/engine"));
    ({ saveFavorites } = await import("../lib/saveFavorites"));
    ({ openPackPayload } = await import("../lib/packs/service"));
  });

  afterAll(() => prisma.$disconnect());

  /** A player with a Hau and a Huna who has seen the little shop. Their pack holds two more Hau. */
  async function newPlayer(isGuest: boolean) {
    const id = `favorites-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : id,
        masks: {
          create: [HAU, HUNA].map((maskId) => ({
            maskId,
            ownedCount: 1,
            unlockedColors: ["standard"],
          })),
        },
        packs: {
          create: {
            packId: PACK_ID,
            fractionalUnits: PACK_UNITS_PER_PACK,
            waitingLook: [HAU, HAU],
          },
        },
      },
    });
    // The first visit sets up the company, so nothing below waits for that.
    await mePayload(isGuest, id);
    const now = new Date();
    await prisma.storyEntry.create({
      data: { userId: id, key: LITTLE_SHOP, reachedAt: now, seenAt: now },
    });
    return id;
  }

  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("from %s", (_, isGuest) => {
    it("start empty, and are kept", async () => {
      const userId = await newPlayer(isGuest);
      expect((await mePayload(isGuest, userId)).favorites).toEqual({ common: null, rare: null });
      await saveFavorites(isGuest, userId, { common: HUNA, rare: HAU });
      expect((await mePayload(isGuest, userId)).favorites).toEqual({ common: HUNA, rare: HAU });
    });

    it.each(["favorite", "pack"])("survive a pack open, the %s first", async (first) => {
      const userId = await newPlayer(isGuest);
      const choose = () => saveFavorites(isGuest, userId, { common: HUNA });
      const open = () =>
        prisma.$transaction(
          (tx) =>
            openPackPayload(
              tx,
              { isGuest, userId },
              { packId: PACK_ID, clientRequestId: randomUUID() },
            ) as Promise<OpenResult>,
        );
      const opened =
        first === "pack"
          ? (await together(prisma, userId, open, choose))[0]
          : (await together(prisma, userId, choose, open))[1];

      expect(opened.masks.map((mask) => mask.mask_id)).toEqual([HAU, HAU]);
      const hau = await prisma.userMask.findFirstOrThrow({ where: { userId, maskId: HAU } });
      expect(hau.ownedCount).toBe(3);
      const progress = await prisma.userPackProgress.findFirstOrThrow({ where: { userId } });
      expect(progress).toMatchObject({ favoriteMasks: [HUNA], waitingLook: [] });
      expect(progress.fractionalUnits).toBeLessThan(PACK_UNITS_PER_PACK);
    });

    it("pass protodermis on at the highest level, once for a request sent twice", async () => {
      const userId = await newPlayer(isGuest);
      await saveFavorites(isGuest, userId, { rare: HAU });
      await prisma.userMask.updateMany({ where: { userId, maskId: HAU }, data: { level: 5 } });
      await prisma.userMask.create({
        data: { userId, maskId: MIRU, ownedCount: 1, essence: 250, unlockedColors: ["standard"] },
      });
      const clientRequestId = randomUUID();
      const open = () =>
        prisma.$transaction(
          (tx) =>
            openPackPayload(
              tx,
              { isGuest, userId },
              { packId: PACK_ID, clientRequestId },
            ) as Promise<OpenResult>,
        );
      const first = await open();
      expect(first.masks.map((mask) => mask.passed_to?.name)).toEqual(["Miru", "Miru"]);
      const again = await open();
      expect(again.masks).toEqual(first.masks.map(({ passed_to: _, ...mask }) => mask));
      // 100 from each Hau: the first brings level 2.
      const miru = await prisma.userMask.findFirstOrThrow({ where: { userId, maskId: MIRU } });
      expect(miru).toMatchObject({ level: 2, essence: 150, ownedCount: 1 });
    });

    it("keep both of two choices made at once", async () => {
      const userId = await newPlayer(isGuest);
      await together(
        prisma,
        userId,
        () => saveFavorites(isGuest, userId, { common: HUNA }),
        () => saveFavorites(isGuest, userId, { rare: HAU }),
      );
      const progress = await prisma.userPackProgress.findFirstOrThrow({ where: { userId } });
      expect(progress.favoriteMasks).toEqual([HUNA, HAU]);
    });
  });
});
