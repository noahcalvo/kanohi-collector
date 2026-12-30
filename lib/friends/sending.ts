import type { Prisma } from "@prisma/client";
import type { prisma } from "@/lib/db/prisma";
import { WEEK_MS, sendState } from "@/lib/friends/rules";
import type { SendState } from "@/lib/types";

/**
 * Whether a player can send each of these friends a pack, from the packs that are saved. The
 * page and the server both ask this, so they never disagree. Three days are less than a week,
 * so one query has everything.
 */
export async function sendStates(
  client: typeof prisma | Prisma.TransactionClient,
  you: { id: string; hasAccount: boolean; seenNamingDay: boolean },
  friendIds: string[],
  now: Date,
): Promise<(friendId: string) => SendState> {
  const packs = await client.friendPack.findMany({
    where: { receiverId: { in: friendIds }, sentAt: { gt: new Date(now.getTime() - WEEK_MS) } },
    select: { senderId: true, receiverId: true, sentAt: true },
    orderBy: { sentAt: "desc" },
  });
  return (friendId) => {
    const received = packs.filter(({ receiverId }) => receiverId === friendId);
    return sendState({
      hasAccount: you.hasAccount,
      seenNamingDay: you.seenNamingDay,
      lastSentAt: received.find(({ senderId }) => senderId === you.id)?.sentAt ?? null,
      received: received.map(({ sentAt }) => sentAt),
      now,
    });
  };
}
