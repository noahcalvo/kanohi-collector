import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { CompanyMember } from "../lib/types";
import { TEST_DATABASE_URL } from "./overlap";

const PACK_ID = "free_daily_v1";
const HAU = "1";
const SET: CompanyMember[] = [
  { character: "you", worn: null },
  { character: "tahu", worn: { mask_id: HAU, color: "red" } },
];
const GRAY: CompanyMember[] = [{ character: "you", worn: { mask_id: HAU, color: "standard" } }];

describe.skipIf(!TEST_DATABASE_URL)("saved sets in the database", () => {
  let prisma: PrismaClient;
  let mePayload: (typeof import("../lib/engine"))["mePayload"];
  let prismaStore: (typeof import("../lib/store/prismaStore"))["prismaStore"];

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ mePayload } = await import("../lib/engine"));
    ({ prismaStore } = await import("../lib/store/prismaStore"));
  });

  afterAll(() => prisma.$disconnect());

  async function newPlayer(isGuest: boolean) {
    const id = `sets-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : id,
        masks: { create: [{ maskId: HAU, ownedCount: 1, unlockedColors: ["standard", "red"] }] },
        packs: { create: { packId: PACK_ID } },
      },
    });
    await mePayload(isGuest, id);
    return id;
  }

  describe.each([
    ["a guest", true],
    ["a signed-in player", false],
  ])("from %s", (_, isGuest) => {
    it("start empty, are kept, and can be replaced", async () => {
      const userId = await newPlayer(isGuest);
      expect(await prismaStore.getSavedSets(userId)).toEqual([null, null, null]);
      await prismaStore.saveSavedSet(userId, 1, SET);
      expect(await prismaStore.getSavedSets(userId)).toEqual([null, SET, null]);
      await prismaStore.saveSavedSet(userId, 1, GRAY);
      expect(await prismaStore.getSavedSets(userId)).toEqual([null, GRAY, null]);
    });

    it("show as empty when they can't be read, and the game still opens", async () => {
      const userId = await newPlayer(isGuest);
      await prisma.savedSet.createMany({
        data: [
          { userId, place: 0, worn: { x: 1 } },
          { userId, place: 7, worn: [{ character: "you", worn: null }] },
        ],
      });
      expect(await prismaStore.getSavedSets(userId)).toEqual([null, null, null]);
      expect((await mePayload(isGuest, userId)).company.length).toBeGreaterThan(0);
    });
  });

  it("counts one player's events of one type", async () => {
    const [ann, ben] = [await newPlayer(true), await newPlayer(true)];
    for (const [userId, type] of [[ann, "equip"], [ann, "equip"], [ann, "wear_set"], [ben, "equip"]]) {
      await prisma.eventRow.create({
        data: { eventId: randomUUID(), userId, type, payload: {}, timestamp: new Date() },
      });
    }
    expect(await prismaStore.countEvents(ann, "equip")).toBe(2);
  });
});
