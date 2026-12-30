import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NO_GIFT, PACK_UNITS_PER_PACK } from "../lib/constants";
import { TEST_DATABASE_URL, together } from "./overlap";

const PACK_ID = "free_daily_v1";

describe.skipIf(!TEST_DATABASE_URL)("gifts that are opened at once", () => {
  let prisma: PrismaClient;
  let mePayload: (typeof import("../lib/engine"))["mePayload"];
  let service: typeof import("../lib/packs/service");

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ mePayload } = await import("../lib/engine"));
    service = await import("../lib/packs/service");
  });

  afterAll(() => prisma.$disconnect());

  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("by %s", (_, isGuest) => {
    /** Someone with two packs and two gifts: Huna reached level 5 and Hau level 2. */
    async function player() {
      const id = `gift-${randomUUID()}`;
      await prisma.user.create({
        data: {
          id,
          clerkId: isGuest ? null : id,
          packs: { create: { packId: PACK_ID, fractionalUnits: 2 * PACK_UNITS_PER_PACK } },
          masks: {
            create: [
              { maskId: "7", ownedCount: 1, level: 5 },
              { maskId: "1", ownedCount: 1, level: 2 },
            ],
          },
        },
      });
      await mePayload(isGuest, id);
      return id;
    }

    const openGift = (userId: string, key: string) =>
      prisma.$transaction((tx) => service.openGiftPayload(tx, { isGuest, userId }, { key }));
    const openDaily = (userId: string) =>
      prisma.$transaction((tx) =>
        service.openPackPayload(
          tx,
          { isGuest, userId },
          { packId: PACK_ID, clientRequestId: randomUUID() },
        ),
      );
    const shown = ({ masks }: Awaited<ReturnType<typeof openGift>>) =>
      masks.map((m) => [m.mask_id, m.color, m.rarity, m.is_new, m.final_level_after]);

    async function saved(userId: string) {
      const masks = await prisma.userMask.findMany({ where: { userId } });
      const progress = await prisma.userPackProgress.findFirstOrThrow({ where: { userId } });
      return {
        opens: await prisma.packOpen.count({ where: { userId } }),
        pulls: await prisma.packOpenPull.count({ where: { packOpen: { userId } } }),
        masks: masks.reduce((sum, mask) => sum + mask.ownedCount, 0),
        units: progress.fractionalUnits,
      };
    }

    it("give the same pack every time they're asked for", async () => {
      const userId = await player();
      const open = () => openGift(userId, "level:7:5");
      const [first, second] = await together(prisma, userId, open, open);
      expect(first.masks).toHaveLength(2);
      expect(shown(second)).toEqual(shown(first));
      expect(shown(await open())).toEqual(shown(first));
      expect(await saved(userId)).toEqual({
        opens: 1,
        pulls: 2,
        masks: 4,
        units: 2 * PACK_UNITS_PER_PACK,
      });
      expect((await mePayload(isGuest, userId)).gifts.opened).toBe(1);
    });

    it("award sound and draw its two masks once across devices", async () => {
      const userId = await player();
      const { prismaStore } = await import("../lib/store/prismaStore");
      const award = () => prismaStore.addStoryEntries(userId, ["sound"], new Date());
      expect((await Promise.all([award(), award()])).sort()).toEqual([0, 1]);
      const open = () => openGift(userId, "sound");
      const [first, second] = await together(prisma, userId, open, open);
      expect(shown(second)).toEqual(shown(first));
      expect(await saved(userId)).toMatchObject({ opens: 1, pulls: 2, masks: 4 });
      expect(await award()).toBe(0);
      expect((await mePayload(isGuest, userId)).gifts.opened).toBe(0);
    });

    it("open one straight after the other", async () => {
      const userId = await player();
      await openGift(userId, "level:7:5");
      const better = await openGift(userId, "level:1:2");
      expect(better.masks[1].rarity).not.toBe("COMMON");
      expect(await saved(userId)).toMatchObject({ opens: 2, pulls: 4, masks: 6 });
    });

    it("open next to a daily pack, which is the only one that's used up", async () => {
      const userId = await player();
      await together(
        prisma,
        userId,
        () => openGift(userId, "level:7:5"),
        () => openDaily(userId),
      );
      expect(await saved(userId)).toEqual({
        opens: 2,
        pulls: 4,
        masks: 6,
        units: PACK_UNITS_PER_PACK,
      });
    });

    it("leave nothing behind when there's no such gift", async () => {
      const userId = await player();
      for (const key of ["level:7:10", "joined:tahu", "hidden:old-mask"]) {
        await expect(openGift(userId, key)).rejects.toMatchObject({ extra: { code: NO_GIFT } });
      }
      expect(await saved(userId)).toMatchObject({ opens: 0, pulls: 0, masks: 2 });
    });
  });
});
