import { randomUUID } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PACK_UNITS_PER_PACK } from "../lib/constants";
import type { LookChoice, OpenResult } from "../lib/types";
import { TEST_DATABASE_URL, together } from "./overlap";

const PACK_ID = "free_daily_v1";
const FOUR_DAYS = 4 * 24 * 3_600_000;
const HAU = "1";
const HUNA = "7";
const PAKARI = "6";

describe.skipIf(!TEST_DATABASE_URL)("memories in the database", () => {
  let prisma: PrismaClient;
  let mePayload: (typeof import("../lib/engine"))["mePayload"];
  let openPackPayload: (typeof import("../lib/packs/service"))["openPackPayload"];
  let prismaStore: (typeof import("../lib/store/prismaStore"))["prismaStore"];

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ mePayload } = await import("../lib/engine"));
    ({ openPackPayload } = await import("../lib/packs/service"));
    ({ prismaStore } = await import("../lib/store/prismaStore"));
  });

  afterAll(() => prisma.$disconnect());

  /** Someone who has visited, with two packs stored and these masks in the next one. */
  async function newPlayer(
    isGuest: boolean,
    waitingLook: string[],
    masks: Prisma.UserMaskCreateWithoutUserInput[],
  ) {
    const id = `memories-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : id,
        packs: {
          create: { packId: PACK_ID, fractionalUnits: 2 * PACK_UNITS_PER_PACK, waitingLook },
        },
        masks: { create: masks },
      },
    });
    await mePayload(isGuest, id);
    return id;
  }

  const openPack = (
    isGuest: boolean,
    userId: string,
    clientRequestId: string,
    choice?: LookChoice,
  ) =>
    prisma.$transaction(
      (tx) =>
        openPackPayload(
          tx,
          { isGuest, userId },
          { packId: PACK_ID, clientRequestId, canLook: Boolean(choice), choice },
        ) as Promise<OpenResult>,
    );

  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("from %s", (_, isGuest) => {
    it.each(["pack", "visit"] as const)(
      "save one memory when a pack and a visit to Home meet, the %s first",
      async (first) => {
        // Every Toa and Vakama are here already, so a pack of Hau brings nobody who'd go first.
        const userId = await newPlayer(isGuest, [HAU, HAU], [
          {
            maskId: HAU,
            ownedCount: 1,
            unlockedColors: ["standard", "red", "blue", "green", "brown", "white", "black"],
          },
          { maskId: HUNA, ownedCount: 1, unlockedColors: ["orange"], equippedColor: "orange" },
        ]);
        const longAgo = new Date(Date.now() - FOUR_DAYS);
        await prisma.storyEntry.updateMany({
          where: { userId },
          data: { reachedAt: longAgo, seenAt: longAgo },
        });

        const requestId = randomUUID();
        const pack = () => openPack(isGuest, userId, requestId);
        const visit = () => mePayload(isGuest, userId, prismaStore, { visitsHome: true });
        const opened =
          first === "pack"
            ? (await together(prisma, userId, pack, visit))[0]
            : (await together(prisma, userId, visit, pack))[1];
        expect(opened.masks.map((mask) => mask.mask_id)).toEqual([HAU, HAU]);

        const memories = () =>
          prisma.storyEntry.findMany({ where: { userId, key: { startsWith: "memory:" } } });
        const saved = await memories();
        expect(saved).toHaveLength(1);
        expect(saved[0]).toMatchObject({ key: "memory:first-morning", seenAt: null });

        // Asking for the same pack again saves nothing more.
        expect(await pack()).toEqual(opened);
        expect(await memories()).toEqual(saved);
      },
    );
  });

  it("bring Onepu once, in a purple that the same request gives again", async () => {
    // About one in three of these packs brings it.
    for (let i = 0; i < 40; i += 1) {
      const userId = await newPlayer(true, [PAKARI, PAKARI], [
        { maskId: PAKARI, ownedCount: 1, unlockedColors: ["standard"] },
      ]);
      const now = new Date();
      await prisma.storyEntry.createMany({
        data: ["memory:wrong-size", "ally:onua"].map((key) => ({
          userId,
          key,
          reachedAt: now,
          seenAt: now,
        })),
      });

      const requestId = randomUUID();
      const keep = () =>
        openPack(true, userId, requestId, { action: "keep", mask_ids: [PAKARI, PAKARI] });
      const opened = await keep();
      if (!opened.masks.some((mask) => mask.color === "purple")) continue;

      expect(await keep()).toEqual(opened);
      expect(await prisma.packOpen.count({ where: { userId } })).toBe(1);
      const members = await prisma.companyMember.findMany({
        where: { userId, character: "onepu" },
      });
      expect(members).toHaveLength(1);
      expect(members[0]).toMatchObject({ maskId: PAKARI, color: "purple" });
      return;
    }
    throw new Error("no purple came");
  });
});
