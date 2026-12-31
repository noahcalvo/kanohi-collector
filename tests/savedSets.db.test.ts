import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PACK_UNITS_PER_PACK } from "../lib/constants";
import type { CompanyMember, OpenResult } from "../lib/types";
import { TEST_DATABASE_URL, together } from "./overlap";

const PACK_ID = "free_daily_v1";
const HAU = "1";
const MIRU = "3";
const SHRINE = "shrine:found";
const SET: CompanyMember[] = [
  { character: "you", worn: null },
  { character: "tahu", worn: { mask_id: HAU, color: "red" } },
];
const GRAY: CompanyMember[] = [{ character: "you", worn: { mask_id: HAU, color: "standard" } }];

describe.skipIf(!TEST_DATABASE_URL)("saved sets in the database", () => {
  let prisma: PrismaClient;
  let mePayload: (typeof import("../lib/engine"))["mePayload"];
  let prismaStore: (typeof import("../lib/store/prismaStore"))["prismaStore"];

  let saveSet: (typeof import("../lib/company/savedSets"))["saveSet"];
  let wearSet: (typeof import("../lib/company/savedSets"))["wearSet"];
  let openPackPayload: (typeof import("../lib/packs/service"))["openPackPayload"];

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ mePayload } = await import("../lib/engine"));
    ({ saveSet, wearSet } = await import("../lib/company/savedSets"));
    ({ openPackPayload } = await import("../lib/packs/service"));
    ({ prismaStore } = await import("../lib/store/prismaStore"));
  });

  afterAll(() => prisma.$disconnect());

  async function newPlayer(isGuest: boolean) {
    const id = `sets-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : id,
        masks: {
          create: [HAU, MIRU].map((maskId) => ({
            maskId,
            ownedCount: 1,
            unlockedColors: ["standard", "red"],
          })),
        },
        packs: { create: { packId: PACK_ID, fractionalUnits: PACK_UNITS_PER_PACK } },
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

  describe("when switching", () => {
    const worn = (yours: string, his: string): CompanyMember[] => [
      { character: "you", worn: { mask_id: yours, color: "red" } },
      { character: "tahu", worn: { mask_id: his, color: "red" } },
    ];

    /** You and Tahu have traded masks between the first two places. The first one is on. */
    async function withTwoSets() {
      const userId = await newPlayer(true);
      await prisma.storyEntry.create({ data: { userId, key: SHRINE, reachedAt: new Date() } });
      await prismaStore.saveCompanyMember(userId, worn(MIRU, HAU)[0]);
      await saveSet(true, userId, 0);
      await prismaStore.saveSavedSet(userId, 1, worn(HAU, MIRU));
      return userId;
    }

    it("lets you and a friend trade masks, there and back", async () => {
      const userId = await withTwoSets();
      for (const [place, company] of [[1, worn(HAU, MIRU)], [0, worn(MIRU, HAU)]] as const) {
        expect(await wearSet(true, userId, { place })).toEqual(company);
        expect(await prismaStore.getCompany(userId)).toEqual(company);
      }
    });

    it("finishes the same switch sent twice at once", async () => {
      const userId = await withTwoSets();
      const again = () => wearSet(true, userId, { place: 1 });
      expect(await together(prisma, userId, again, again)).toEqual([worn(HAU, MIRU), worn(HAU, MIRU)]);
      expect(await prismaStore.getCompany(userId)).toEqual(worn(HAU, MIRU));
    });

    it.each(["pack", "switch"])("loses nothing beside a pack open, the %s first", async (first) => {
      const userId = await withTwoSets();
      const switching = () => wearSet(true, userId, { place: 1 });
      const open = () =>
        prisma.$transaction(
          (tx) =>
            openPackPayload(
              tx,
              { isGuest: true, userId },
              { packId: PACK_ID, clientRequestId: randomUUID() },
            ) as Promise<OpenResult>,
        );
      const opened =
        first === "pack"
          ? (await together(prisma, userId, open, switching))[0]
          : (await together(prisma, userId, switching, open))[1];

      const company = await prismaStore.getCompany(userId);
      expect(company.slice(0, 2)).toEqual(worn(HAU, MIRU));
      const found = await prisma.userMask.findMany({ where: { userId } });
      expect(found.reduce((sum, mask) => sum + mask.ownedCount, 0)).toBe(2 + opened.masks.length);
      const progress = await prisma.userPackProgress.findFirstOrThrow({ where: { userId } });
      expect(progress.fractionalUnits).toBeLessThan(PACK_UNITS_PER_PACK);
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
