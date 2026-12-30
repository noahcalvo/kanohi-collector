import { Prisma } from "@prisma/client";
import { DAILY_PACK_ID, FRIEND_LIMIT } from "@/lib/constants";
import { prisma } from "@/lib/db/prisma";
import { readCode } from "@/lib/friends/code";
import { cleanName } from "@/lib/friends/name";
import { newCode } from "@/lib/friends/newCode";
import { sendStates } from "@/lib/friends/sending";
import { FRIENDS } from "@/lib/friends/words";
import type { PackActor } from "@/lib/packs/service";
import { createPrismaStore, prismaStore } from "@/lib/store/prismaStore";
import { NAMING_DAY } from "@/lib/story/memories";
import { FIRST_FRIEND } from "@/lib/story/milestones";
import type { FriendInvite } from "@/lib/types";

// A guest's player id is also their login. Nothing here returns one, or puts it in an error.

const CODE_ATTEMPTS = 5;

type Client = typeof prisma | Prisma.TransactionClient;

/** Never a 400: the page takes that for a change that may have been saved. */
function refuse(statusCode: 404 | 409, code: string, message: string): Error {
  return Object.assign(new Error(message), { statusCode, extra: { code } });
}

const badCode = () => refuse(404, "BAD_CODE", FRIENDS.badCode);
const noName = () => refuse(409, "NO_NAME", "Choose a name first.");

/** What friends call a player from now on. Their first name comes with their code. */
export async function saveFriendName(
  actor: PackActor,
  typed: string,
): Promise<{ name: string; code: string }> {
  const name = cleanName(typed);
  if (!name) throw noName();
  const { id } = await playerOf(actor);
  await prisma.user.update({ where: { id }, data: { friendName: name } });
  // Only if there's none yet, so two first names at once end up with the same code.
  await giveCode({ id, friendCode: null });
  const { friendCode } = await prisma.user.findUniqueOrThrow({
    where: { id },
    select: { friendCode: true },
  });
  return { name, code: friendCode! };
}

/** A new code for a player. The old one stops working, and friends stay friends. */
export async function changeFriendCode(actor: PackActor): Promise<{ code: string }> {
  const { id, friendName } = await playerOf(actor);
  if (!friendName) throw noName();
  const code = await giveCode({ id });
  return { code };
}

/**
 * Who a code belongs to, before anyone is added. Null if it wouldn't work for this player.
 * Their own code and a friend's are found too: adding says what's wrong with those.
 */
export async function friendInvite(
  actor: PackActor,
  typed: string,
): Promise<FriendInvite | null> {
  const code = readCode(typed);
  const owner = code && (await ownerOf(prisma, code));
  if (!owner) return null;
  const you = await playerOf(actor);
  const before = await friendshipOf(prisma, you.id, owner.id);
  if (before && isShutOut(before, you.id)) return null;
  return { code: owner.friendCode, name: owner.friendName, needs_name: !you.friendName };
}

/** Makes two players friends at once. The first friend either of them has brings a pack. */
export async function addFriend(
  actor: PackActor,
  typed: string,
): Promise<{ id: string; name: string }> {
  const code = readCode(typed);
  const found = code && (await ownerOf(prisma, code));
  if (!found) throw badCode();
  const { id: yourId } = await playerOf(actor);
  if (found.id === yourId) throw refuse(409, "OWN_CODE", "That's your own code.");

  return prisma.$transaction(async (tx) => {
    await lockBoth(tx, yourId, found.id);
    // Anything may have changed while this waited.
    const owner = await ownerOf(tx, found.friendCode);
    if (owner?.id !== found.id) throw badCode();
    const before = await friendshipOf(tx, yourId, owner.id);
    if (before && isShutOut(before, yourId)) throw badCode();
    if (before && !before.endedAt) {
      const message = `You and ${owner.friendName} are already friends.`;
      throw refuse(409, "ALREADY_FRIENDS", message);
    }
    await checkReady(tx, yourId);
    for (const id of [yourId, owner.id]) {
      if ((await countFriends(tx, id)) >= FRIEND_LIMIT) {
        throw refuse(409, "NO_ROOM", "There's no room for another friend.");
      }
    }

    const now = new Date();
    // A friend who's back is a new friend in the list, on the same row.
    const { id } = await tx.friendship.upsert({
      where: { userAId_userBId: pairOf(yourId, owner.id) },
      create: { ...pairOf(yourId, owner.id), createdAt: now },
      update: { createdAt: now, endedAt: null, endedById: null },
      select: { id: true },
    });
    const store = createPrismaStore(tx);
    // Skipped for whoever has it already, so it's once ever.
    await store.addStoryEntries(yourId, [FIRST_FRIEND], now);
    await store.addStoryEntries(owner.id, [FIRST_FRIEND], now);
    return { id, name: owner.friendName };
  });
}

/** Takes two players off each other's lists. Nobody is told, not even that it was over already. */
export async function removeFriend(actor: PackActor, friendshipId: string): Promise<void> {
  const { id: yourId } = await playerOf(actor);
  const friendId = await otherOf(friendshipId, yourId);
  await prisma.$transaction(async (tx) => {
    await lockBoth(tx, yourId, friendId);
    await tx.friendship.updateMany({
      where: { id: friendshipId, endedAt: null },
      data: { endedAt: new Date(), endedById: yourId },
    });
  });
}

/**
 * Sends a friend a pack, which waits with the crab until they open it. Asking again with the
 * same request id changes nothing. The packs that are saved decide whether one can be sent, so
 * they're counted under the friend's lock: two friends can't both take the last place.
 */
export async function sendFriendPack(
  actor: PackActor,
  friendshipId: string,
  clientRequestId: string,
): Promise<void> {
  const { id: yourId } = await playerOf(actor);
  const friendId = await otherOf(friendshipId, yourId);
  await prisma.$transaction(async (tx) => {
    await lockBoth(tx, yourId, friendId);
    const request = { senderId: yourId, clientRequestId };
    const sent = await tx.friendPack.findUnique({
      where: { senderId_clientRequestId: request },
      select: { id: true },
    });
    if (sent) return;

    const friendship = await friendshipOf(tx, yourId, friendId);
    const you = await tx.user.findUniqueOrThrow({
      where: { id: yourId },
      select: {
        clerkId: true,
        friendName: true,
        story: { where: { key: NAMING_DAY, seenAt: { not: null } }, select: { key: true } },
      },
    });
    const sender = {
      id: yourId,
      hasAccount: you.clerkId !== null,
      seenNamingDay: you.story.length > 0,
    };
    // Taken after the lock, so packs are saved in the order they were sent.
    const now = new Date();
    const stateOf = await sendStates(tx, sender, [friendId], now);
    // A friend always has a name, so one without isn't a friend.
    if (!you.friendName || friendship?.endedAt !== null || stateOf(friendId).kind !== "ready") {
      throw refuse(409, "CANT_SEND", "Can't send this friend a pack now");
    }
    await tx.friendPack.create({
      data: { ...request, receiverId: friendId, senderName: you.friendName, sentAt: now },
    });
  });
}

// --- players ---

async function playerOf(actor: PackActor): Promise<{ id: string; friendName: string | null }> {
  const { id } = await prismaStore.getOrCreateUser(actor.isGuest, actor.userId);
  return prisma.user.findUniqueOrThrow({ where: { id }, select: { id: true, friendName: true } });
}

async function ownerOf(client: Client, code: string) {
  const owner = await client.user.findUnique({
    where: { friendCode: code },
    select: { id: true, friendName: true },
  });
  // A code only ever comes with a name.
  return owner?.friendName ? { id: owner.id, friendName: owner.friendName, friendCode: code } : null;
}

/** Gives a player a new code, and another one if somebody already has it. */
async function giveCode(where: Prisma.UserWhereInput): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const code = newCode();
    try {
      await prisma.user.updateMany({ where, data: { friendCode: code } });
      return code;
    } catch (err) {
      const isTaken = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!isTaken || attempt === CODE_ATTEMPTS) throw err;
    }
  }
}

async function checkReady(tx: Prisma.TransactionClient, id: string): Promise<void> {
  const you = await tx.user.findUniqueOrThrow({
    where: { id },
    select: {
      friendName: true,
      masks: { where: { ownedCount: { gt: 0 } }, take: 1, select: { id: true } },
    },
  });
  if (you.masks.length === 0) {
    throw refuse(409, "NO_MASK", "Find your first mask before you add a friend.");
  }
  if (!you.friendName) throw noName();
}

// --- pairs ---

/** The two of a friendship, the way they're saved. */
function pairOf(a: string, b: string): { userAId: string; userBId: string } {
  return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
}

/**
 * Takes both players' locks, the ones a pack open takes. Always in the order of their ids,
 * so two people adding each other can't each hold what the other waits for.
 */
async function lockBoth(tx: Prisma.TransactionClient, a: string, b: string): Promise<void> {
  const store = createPrismaStore(tx);
  const { userAId, userBId } = pairOf(a, b);
  await store.lockUserPackProgress(userAId, DAILY_PACK_ID);
  await store.lockUserPackProgress(userBId, DAILY_PACK_ID);
}

/** The other player of a friendship, also after it ended. Fails if you were never in it. */
async function otherOf(friendshipId: string, yourId: string): Promise<string> {
  const friendship = await prisma.friendship.findUnique({ where: { id: friendshipId } });
  if (friendship?.userAId === yourId) return friendship.userBId;
  if (friendship?.userBId === yourId) return friendship.userAId;
  throw refuse(404, "NO_FRIEND", "No such friend");
}

function friendshipOf(client: Client, a: string, b: string) {
  return client.friendship.findUnique({ where: { userAId_userBId: pairOf(a, b) } });
}

/** Whether the other one ended it. Only whoever did can start it again. */
function isShutOut(
  { endedAt, endedById }: { endedAt: Date | null; endedById: string | null },
  yourId: string,
): boolean {
  return endedAt !== null && endedById !== yourId;
}

function countFriends(tx: Prisma.TransactionClient, id: string): Promise<number> {
  return tx.friendship.count({
    where: { endedAt: null, OR: [{ userAId: id }, { userBId: id }] },
  });
}
