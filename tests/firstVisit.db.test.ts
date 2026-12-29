import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PACK_UNITS_PER_PACK } from "../lib/constants";
import type { OpenResult } from "../lib/types";
import { TEST_DATABASE_URL, together } from "./overlap";

const PACK_ID = "free_daily_v1";

describe.skipIf(!TEST_DATABASE_URL)("requests that overlap on the company", () => {
  let prisma: PrismaClient;
  let mePayload: (typeof import("../lib/engine"))["mePayload"];
  let wearMask: (typeof import("../lib/company/wear"))["wearMask"];
  let openPackPayload: (typeof import("../lib/packs/service"))["openPackPayload"];

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ mePayload } = await import("../lib/engine"));
    ({ wearMask } = await import("../lib/company/wear"));
    ({ openPackPayload } = await import("../lib/packs/service"));
  });

  afterAll(() => prisma.$disconnect());

  /** A player from before the company: a red Hau as Toa, an orange Huna as Turaga, and a red Miru. */
  async function oldPlayer(isGuest: boolean) {
    const id = `first-visit-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : id,
        packs: { create: { packId: PACK_ID, fractionalUnits: 2 * PACK_UNITS_PER_PACK } },
        masks: {
          create: [
            { maskId: "1", ownedCount: 1, equippedSlot: "TOA", unlockedColors: ["red"], equippedColor: "red" },
            { maskId: "7", ownedCount: 1, equippedSlot: "TURAGA", unlockedColors: ["orange"], equippedColor: "orange" },
            { maskId: "3", ownedCount: 1, unlockedColors: ["red"] },
          ],
        },
      },
    });
    return id;
  }

  async function saved(userId: string) {
    const [company, story, progress] = await Promise.all([
      prisma.companyMember.findMany({ where: { userId } }),
      prisma.storyEntry.findMany({ where: { userId } }),
      prisma.userPackProgress.findFirstOrThrow({ where: { userId } }),
    ]);
    return {
      company: Object.fromEntries(company.map((m) => [m.character, m.maskId && `${m.maskId} ${m.color}`])),
      keys: story.map((entry) => entry.key).sort(),
      members: company.length,
      units: progress.fractionalUnits,
    };
  }

  it("keeps gray for older masks while a newly granted tutorial mask has just its own color", async () => {
    const userId = await oldPlayer(true);
    const { grantStarterMask } = await import("../lib/engine");
    const { createPrismaStore } = await import("../lib/store/prismaStore");
    await prisma.$transaction((tx) =>
      grantStarterMask(userId, { mask_id: "2", color: "blue" }, createPrismaStore(tx)),
    );
    const { unlocked_colors } = await mePayload(true, userId);
    expect(unlocked_colors["1"]).toContain("standard");
    expect(unlocked_colors["2"]).toEqual(["blue"]);
  });

  // Only a signed-in player's requests lock their account's row, so each case needs both.
  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("from %s", (_, isGuest) => {
    const openPack = (userId: string) =>
      prisma.$transaction((tx) =>
        openPackPayload(
          tx,
          { isGuest, userId },
          { packId: PACK_ID, clientRequestId: randomUUID() },
        ) as Promise<OpenResult>,
      );

    it("set up one company when two first visits meet", async () => {
      const userId = await oldPlayer(isGuest);
      const [a, b] = await together(
        prisma,
        userId,
        () => mePayload(isGuest, userId),
        () => mePayload(isGuest, userId),
      );
      expect(b.company).toEqual(a.company);
      expect(b.scenes).toEqual(a.scenes);
      expect(await saved(userId)).toEqual({
        company: { you: null, tahu: "1 red", vakama: "7 orange" },
        keys: [...(isGuest ? [] : ["account"]), "ally:tahu", "joined:tahu", "joined:vakama"],
        members: 3,
        units: 2 * PACK_UNITS_PER_PACK,
      });
    });

    it("set up one company when a first visit meets a pack open", async () => {
      const userId = await oldPlayer(isGuest);
      const [, opened] = await together(
        prisma,
        userId,
        () => mePayload(isGuest, userId),
        () => openPack(userId),
      );
      expect(opened.masks).toHaveLength(2);
      const { company, keys, units } = await saved(userId);
      expect(company).toMatchObject({ you: null, tahu: "1 red", vakama: "7 orange" });
      expect(new Set(keys).size).toBe(keys.length);
      expect(units).toBe(PACK_UNITS_PER_PACK);
    });

    it("both finish when a swap meets a pack open", async () => {
      const userId = await oldPlayer(isGuest);
      await mePayload(isGuest, userId);
      const [, opened] = await together(
        prisma,
        userId,
        () => wearMask(isGuest, userId, { character: "tahu", maskId: "3", confirmPackLoss: true }),
        () => openPack(userId),
      );
      expect(opened.masks).toHaveLength(2);
      const { company, units } = await saved(userId);
      expect(company.tahu).toBe("3 red");
      expect(units).toBe(PACK_UNITS_PER_PACK);
    });

    it("leave each mask and color on one character when two swaps meet", async () => {
      const userId = await oldPlayer(isGuest);
      await mePayload(isGuest, userId);
      await together(
        prisma,
        userId,
        () => wearMask(isGuest, userId, { character: "you", maskId: "3", color: "red" }),
        () => wearMask(isGuest, userId, { character: "tahu", maskId: "3", confirmPackLoss: true }),
      );
      // You had the red one first, so when he takes it yours turns gray.
      const { company } = await saved(userId);
      expect(company).toMatchObject({ you: "3 standard", tahu: "3 red" });
    });
  });
});
