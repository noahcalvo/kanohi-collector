import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PACK_UNITS_PER_PACK } from "../lib/constants";
import { TEST_DATABASE_URL } from "./overlap";

const PACK_ID = "free_daily_v1";

describe.skipIf(!TEST_DATABASE_URL)("rows a newer version saved", () => {
  let prisma: PrismaClient;
  let mePayload: (typeof import("../lib/engine"))["mePayload"];
  let wearMask: (typeof import("../lib/company/wear"))["wearMask"];
  let openPackPayload: (typeof import("../lib/packs/service"))["openPackPayload"];
  let guestUpgradeStore: (typeof import("../lib/store/guestUpgradeStore"))["guestUpgradeStore"];
  let upgradeGuest: (typeof import("../lib/guestUpgrade"))["upgradeGuest"];

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    ({ mePayload } = await import("../lib/engine"));
    ({ wearMask } = await import("../lib/company/wear"));
    ({ openPackPayload } = await import("../lib/packs/service"));
    ({ guestUpgradeStore } = await import("../lib/store/guestUpgradeStore"));
    ({ upgradeGuest } = await import("../lib/guestUpgrade"));
  });

  afterAll(() => prisma.$disconnect());

  it("stay as they are through a visit, a pack, a change of mask and signing up", async () => {
    const id = `unknown-story-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        packs: { create: { packId: PACK_ID, fractionalUnits: PACK_UNITS_PER_PACK } },
        masks: {
          create: [
            { maskId: "1", ownedCount: 1, unlockedColors: ["red"], equippedColor: "red" },
            { maskId: "3", ownedCount: 1, unlockedColors: ["standard", "yellow"] },
          ],
        },
      },
    });
    await mePayload(true, id);

    const { id: memberId } = await prisma.companyMember.create({
      data: { userId: id, character: "someone-new", maskId: "3", color: "yellow" },
    });
    const { id: entryId } = await prisma.storyEntry.create({
      data: { userId: id, key: "newer:thing", reachedAt: new Date() },
    });
    const member = await prisma.companyMember.findUniqueOrThrow({ where: { id: memberId } });
    const entry = await prisma.storyEntry.findUniqueOrThrow({ where: { id: entryId } });

    await mePayload(true, id);
    await prisma.$transaction((tx) =>
      openPackPayload(
        tx,
        { isGuest: true, userId: id },
        { packId: PACK_ID, clientRequestId: randomUUID() },
      ),
    );
    await wearMask(true, id, { character: "you", maskId: "3", color: "standard" });
    // While still a guest.
    await expect(
      wearMask(true, id, { character: "you", maskId: "3", color: "yellow" }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(
      await upgradeGuest(guestUpgradeStore, { guestId: id, clerkId: `clerk-${id}` }),
    ).toBe("linked");

    expect(await prisma.companyMember.findUnique({ where: { id: member.id } })).toEqual(member);
    expect(await prisma.storyEntry.findUnique({ where: { id: entry.id } })).toEqual(entry);
  });
});
