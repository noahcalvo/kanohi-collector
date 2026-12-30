import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PACK_UNITS_PER_PACK } from "../lib/constants";
import type { OpenResult } from "../lib/types";
import { TEST_DATABASE_URL, untilWaiting } from "./overlap";

const PACK_ID = "free_daily_v1";
const HAU = "1";

describe.skipIf(!TEST_DATABASE_URL)("a color change that overlaps a pack open", () => {
  let prisma: PrismaClient;
  let setMaskColor: (typeof import("../lib/engine"))["setMaskColor"];
  let openPackPayload: (typeof import("../lib/packs/service"))["openPackPayload"];

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ setMaskColor } = await import("../lib/engine"));
    ({ openPackPayload } = await import("../lib/packs/service"));
  });

  afterAll(() => prisma.$disconnect());

  /** A player in a gray Hau who has found the red one. */
  async function newPlayer(isGuest: boolean, withPacks: boolean) {
    const id = `mask-color-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : id,
        masks: {
          create: { maskId: HAU, ownedCount: 1, unlockedColors: ["standard", "red"] },
        },
        // The pack was looked into already, so it's sure to hold two more.
        packs: withPacks
          ? {
              create: {
                packId: PACK_ID,
                fractionalUnits: PACK_UNITS_PER_PACK,
                waitingLook: [HAU, HAU],
              },
            }
          : undefined,
      },
    });
    return id;
  }

  /** Runs `work` while no one can save a mask, though everyone can still read them. */
  const whileNoMaskSaves = (work: () => Promise<void>) =>
    prisma.$transaction(async (tx) => {
      await tx.$executeRaw`LOCK TABLE "UserMask" IN SHARE MODE`;
      await work();
    });

  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("from %s", (_, isGuest) => {
    const wearRed = (userId: string) => setMaskColor(isGuest, userId, HAU, "red");
    const openPack = (userId: string) =>
      prisma.$transaction(
        (tx) =>
          openPackPayload(
            tx,
            { isGuest, userId },
            { packId: PACK_ID, clientRequestId: randomUUID() },
          ) as Promise<OpenResult>,
      );

    it.each(["color", "pack"])("keeps both when the %s comes first", async (first) => {
      const userId = await newPlayer(isGuest, true);
      let changing!: ReturnType<typeof wearRed>;
      let opening!: ReturnType<typeof openPack>;
      const change = () => (changing = wearRed(userId));
      const open = () => (opening = openPack(userId));
      await whileNoMaskSaves(async () => {
        const [a, b] = first === "color" ? [change, open] : [open, change];
        // Failures are reported below, after the lock is gone.
        a().catch(() => {});
        await untilWaiting(prisma, 1);
        b().catch(() => {});
        await untilWaiting(prisma, 2);
      });
      const [, opened] = await Promise.all([changing, opening]);

      const last = opened.masks[1];
      expect(opened.masks.map((mask) => mask.mask_id)).toEqual([HAU, HAU]);
      const hau = await prisma.userMask.findFirstOrThrow({ where: { userId } });
      expect(hau).toMatchObject({
        ownedCount: 3,
        essence: last.final_essence_remaining,
        level: last.final_level_after,
        unlockedColors: last.unlocked_colors,
        equippedColor: "red",
      });
    });

    it("holds the lock even for a player who had no pack progress yet", async () => {
      const userId = await newPlayer(isGuest, false);
      let changing!: ReturnType<typeof wearRed>;
      await whileNoMaskSaves(async () => {
        changing = wearRed(userId);
        changing.catch(() => {});
        await untilWaiting(prisma, 1);
        expect(await prisma.userPackProgress.count({ where: { userId } })).toBe(1);
        const free = await prisma.$queryRaw<unknown[]>`
          SELECT 1 FROM "UserPackProgress" WHERE "userId" = ${userId} FOR UPDATE SKIP LOCKED
        `;
        expect(free).toEqual([]);
      });
      expect((await changing).equipped_color).toBe("red");
    });
  });
});
