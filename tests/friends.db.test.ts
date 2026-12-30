import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { FRIEND_LIMIT, PACK_UNITS_PER_PACK } from "../lib/constants";
import { TEST_DATABASE_URL, together } from "./overlap";

const PACK_ID = "free_daily_v1";
const FIRST_FRIEND = "first-friend";
const refused = (code: string, statusCode: number, message?: string) => ({
  statusCode,
  extra: { code },
  ...(message ? { message } : {}),
});
const BAD_CODE = refused("BAD_CODE", 404, "This code doesn't work.");

// The real one, unless a test says which code comes next.
vi.mock("../lib/friends/newCode", async (importActual) => {
  const { newCode } = await importActual<typeof import("../lib/friends/newCode")>();
  return { newCode: vi.fn(newCode) };
});

describe.skipIf(!TEST_DATABASE_URL)("friends in the database", () => {
  let prisma: PrismaClient;
  let service: typeof import("../lib/friends/service");
  let newCode: ReturnType<typeof vi.fn>;

  beforeAll(async () => {
    process.env.DATABASE_URL = TEST_DATABASE_URL;
    ({ prisma } = await import("../lib/db/prisma"));
    service = await import("../lib/friends/service");
    newCode = (await import("../lib/friends/newCode")).newCode as typeof newCode;
  });

  afterAll(() => prisma.$disconnect());

  /** Someone with a mask, who may have no name yet. */
  async function player({ isGuest = true, masks = 1 } = {}) {
    const id = `friends-${randomUUID()}`;
    await prisma.user.create({
      data: {
        id,
        clerkId: isGuest ? null : `clerk-${id}`,
        packs: { create: { packId: PACK_ID, fractionalUnits: PACK_UNITS_PER_PACK } },
        masks: { create: masks ? [{ maskId: "1", ownedCount: masks }] : [] },
      },
    });
    return { id, actor: { isGuest, userId: isGuest ? id : `clerk-${id}` } };
  }

  /** The same, with a name and so with a code. */
  async function named(name: string, more?: Parameters<typeof player>[0]) {
    const someone = await player(more);
    const { code } = await service.saveFriendName(someone.actor, name);
    return { ...someone, name, code };
  }

  const friendshipsOf = (id: string) =>
    prisma.friendship.findMany({ where: { OR: [{ userAId: id }, { userBId: id }] } });
  const giftsOf = (userId: string) =>
    prisma.storyEntry.findMany({ where: { userId, key: FIRST_FRIEND } });

  /** Gives someone as many friends as fit. */
  async function fill(id: string) {
    const others = Array.from({ length: FRIEND_LIMIT }, () => `friends-${randomUUID()}`);
    await prisma.user.createMany({ data: others.map((other) => ({ id: other })) });
    await prisma.friendship.createMany({
      data: others.map((other) => {
        const [userAId, userBId] = [id, other].sort();
        return { userAId, userBId };
      }),
    });
  }

  describe("a name and a code", () => {
    it("come together, and the code stays when the name changes", async () => {
      const { id, actor } = await player();
      const first = await service.saveFriendName(actor, "  Noah \n C ");
      expect(first).toEqual({ name: "Noah C", code: expect.stringMatching(/^[0-9A-Z]{8}$/) });
      expect(await service.saveFriendName(actor, "Lena")).toEqual({ name: "Lena", code: first.code });
      expect(await prisma.user.findUniqueOrThrow({ where: { id } })).toMatchObject({
        friendName: "Lena",
        friendCode: first.code,
      });
    });

    it("are the same when the name is saved twice at once", async () => {
      const { actor } = await player();
      const [a, b] = await Promise.all([
        service.saveFriendName(actor, "Noah"),
        service.saveFriendName(actor, "Noah"),
      ]);
      expect(a).toEqual(b);
    });

    it("need more than a blank", async () => {
      const { id, actor } = await player();
      await expect(service.saveFriendName(actor, " \u200b ")).rejects.toMatchObject(
        refused("NO_NAME", 409, "Choose a name first."),
      );
      expect((await prisma.user.findUniqueOrThrow({ where: { id } })).friendCode).toBeNull();
    });

    it("come with another code if somebody has that one", async () => {
      const lena = await named("Lena");
      newCode.mockReturnValueOnce(lena.code);
      const noah = await named("Noah");
      expect(noah.code).not.toBe(lena.code);
      newCode.mockReturnValueOnce(lena.code);
      const { code } = await service.changeFriendCode(noah.actor);
      expect([lena.code, noah.code]).not.toContain(code);
    });

    it("come in that order: there's no code to change without a name", async () => {
      const { id, actor } = await player();
      await expect(service.changeFriendCode(actor)).rejects.toMatchObject(refused("NO_NAME", 409));
      expect((await prisma.user.findUniqueOrThrow({ where: { id } })).friendCode).toBeNull();
    });
  });

  describe("an invitation", () => {
    it("says who it's from, and whether you still need a name", async () => {
      const lena = await named("Lena");
      const { actor } = await player();
      const link = `https://example.com/friends?code=${lena.code}`;
      const invite = { code: lena.code, name: "Lena" };
      expect(await service.friendInvite(actor, link)).toEqual({ ...invite, needs_name: true });
      await service.saveFriendName(actor, "Noah");
      expect(await service.friendInvite(actor, link)).toEqual({ ...invite, needs_name: false });
    });

    it("adds nobody", async () => {
      const [lena, noah] = [await named("Lena"), await named("Noah")];
      await service.friendInvite(noah.actor, lena.code);
      expect(await friendshipsOf(noah.id)).toEqual([]);
    });
  });

  describe("adding a friend", () => {
    it.each([
      ["guests", true],
      ["signed-in players", false],
    ])("makes two %s friends at once, with a pack for both", async (_, isGuest) => {
      const [lena, noah] = [await named("Lena", { isGuest }), await named("Noah", { isGuest })];
      const added = await service.addFriend(noah.actor, lena.code);
      const rows = await friendshipsOf(noah.id);
      expect(rows).toHaveLength(1);
      expect(added).toEqual({ id: rows[0].id, name: "Lena" });
      expect([rows[0].userAId, rows[0].userBId]).toEqual([lena.id, noah.id].sort());
      expect(rows[0].endedAt).toBeNull();
      for (const { id } of [lena, noah]) {
        expect(await giftsOf(id)).toMatchObject([
          { reachedAt: expect.any(Date), seenAt: null, giftOpenedAt: null },
        ]);
      }
    });

    it("makes one friendship when both add each other at once", async () => {
      const [a, b] = [await named("Lena"), await named("Noah")].sort((x, y) =>
        x.id < y.id ? -1 : 1,
      );
      const caught = (work: Promise<unknown>) => work.catch((err: unknown) => err);
      const [first, second] = await together(
        prisma,
        a.id,
        () => service.addFriend(a.actor, b.code),
        () => caught(service.addFriend(b.actor, a.code)),
      );
      expect(first.name).toBe(b.name);
      expect(second).toMatchObject(
        refused("ALREADY_FRIENDS", 409, `You and ${a.name} are already friends.`),
      );
      expect(await friendshipsOf(a.id)).toHaveLength(1);
      expect(await giftsOf(a.id)).toHaveLength(1);
      expect(await giftsOf(b.id)).toHaveLength(1);
    });

    it("refuses codes that nobody has, or no longer", async () => {
      const [lena, noah] = [await named("Lena"), await named("Noah")];
      const { code } = await service.changeFriendCode(lena.actor);
      expect(code).not.toBe(lena.code);
      for (const typed of [lena.code, "", "hello"]) {
        await expect(service.addFriend(noah.actor, typed)).rejects.toMatchObject(BAD_CODE);
        expect(await service.friendInvite(noah.actor, typed)).toBeNull();
      }
      expect(await friendshipsOf(noah.id)).toEqual([]);
      expect(await service.addFriend(noah.actor, code)).toMatchObject({ name: "Lena" });
    });

    it("refuses your own code", async () => {
      const { actor, code } = await named("Noah");
      await expect(service.addFriend(actor, code)).rejects.toMatchObject(
        refused("OWN_CODE", 409, "That's your own code."),
      );
    });

    it("needs a mask, and then a name", async () => {
      const lena = await named("Lena");
      const newcomer = await player({ masks: 0 });
      await expect(service.addFriend(newcomer.actor, lena.code)).rejects.toMatchObject(
        refused("NO_MASK", 409, "Find your first mask before you add a friend."),
      );
      const nameless = await player();
      await expect(service.addFriend(nameless.actor, lena.code)).rejects.toMatchObject(
        refused("NO_NAME", 409, "Choose a name first."),
      );
      expect(await friendshipsOf(lena.id)).toEqual([]);
      expect(await giftsOf(lena.id)).toEqual([]);
    });

    it("has room for 100, on either side", async () => {
      const [lena, noah] = [await named("Lena"), await named("Noah")];
      await fill(lena.id);
      const noRoom = refused("NO_ROOM", 409, "There's no room for another friend.");
      await expect(service.addFriend(lena.actor, noah.code)).rejects.toMatchObject(noRoom);
      await expect(service.addFriend(noah.actor, lena.code)).rejects.toMatchObject(noRoom);
      expect(await friendshipsOf(noah.id)).toEqual([]);

      const [{ id }] = await friendshipsOf(lena.id);
      await service.removeFriend(lena.actor, id);
      expect(await service.addFriend(noah.actor, lena.code)).toMatchObject({ name: "Lena" });
    });
  });

  describe("removing a friend", () => {
    /** Noah has removed Lena. */
    async function removed() {
      const [lena, noah] = [await named("Lena"), await named("Noah")];
      const { id } = await service.addFriend(lena.actor, noah.code);
      await service.removeFriend(noah.actor, id);
      return { lena, noah, id };
    }

    it("ends it for both, and remembers who did", async () => {
      const { noah, id } = await removed();
      expect(await prisma.friendship.findUniqueOrThrow({ where: { id } })).toMatchObject({
        endedAt: expect.any(Date),
        endedById: noah.id,
      });
    });

    it("keeps them out, with the current code and with a new one", async () => {
      const { lena, noah, id } = await removed();
      const { code } = await service.changeFriendCode(noah.actor);
      for (const typed of [noah.code, code]) {
        await expect(service.addFriend(lena.actor, typed)).rejects.toMatchObject(BAD_CODE);
        expect(await service.friendInvite(lena.actor, typed)).toBeNull();
      }
      const row = await prisma.friendship.findUniqueOrThrow({ where: { id } });
      expect(row.endedAt).not.toBeNull();
    });

    it("can be undone by whoever did it, without another gift", async () => {
      const { lena, noah, id } = await removed();
      expect(await service.friendInvite(noah.actor, lena.code)).toMatchObject({ name: "Lena" });
      expect(await service.addFriend(noah.actor, lena.code)).toEqual({ id, name: "Lena" });
      expect(await friendshipsOf(noah.id)).toMatchObject([{ id, endedAt: null, endedById: null }]);
      expect(await giftsOf(lena.id)).toHaveLength(1);
      expect(await giftsOf(noah.id)).toHaveLength(1);
    });

    it("says nothing when it had already ended, and changes nothing", async () => {
      const { lena, noah, id } = await removed();
      const before = await prisma.friendship.findUniqueOrThrow({ where: { id } });
      await service.removeFriend(noah.actor, id);
      await service.removeFriend(lena.actor, id);
      expect(await prisma.friendship.findUniqueOrThrow({ where: { id } })).toEqual(before);
    });

    it("can't be done by anyone else", async () => {
      const [lena, noah, stranger] = [await named("Lena"), await named("Noah"), await player()];
      const { id } = await service.addFriend(lena.actor, noah.code);
      const notFound = { statusCode: 404 };
      await expect(service.removeFriend(stranger.actor, id)).rejects.toMatchObject(notFound);
      await expect(service.removeFriend(lena.actor, "nothing")).rejects.toMatchObject(notFound);
      expect(await friendshipsOf(lena.id)).toMatchObject([{ id, endedAt: null }]);
    });
  });
});
