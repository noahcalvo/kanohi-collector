import { prisma } from "../db/prisma";
import type { GuestUpgradeStore } from "../guestUpgrade";

// Thrown inside the transaction only to roll it back.
class GuestAlreadyClaimed extends Error {}

// One mask is enough to know a player has a collection.
const collectionSelect = {
  clerkId: true,
  id: true,
  masks: { select: { id: true }, take: 1 },
} as const;

async function findPlayer(where: { id: string } | { clerkId: string }) {
  const player = await prisma.user.findUnique({
    where,
    select: collectionSelect,
  });
  return player
    ? {
        id: player.id,
        clerkId: player.clerkId,
        hasCollection: player.masks.length > 0,
      }
    : null;
}

export const guestUpgradeStore: GuestUpgradeStore = {
  findGuest: (id) => findPlayer({ id }),

  findAccount: (clerkId) => findPlayer({ clerkId }),

  async link({ guestId, clerkId, releaseUserId }) {
    try {
      await prisma.$transaction(async (tx) => {
        if (releaseUserId) {
          // Only while still empty, so a collection is never stranded. If it
          // gained masks, the claim below fails on the unique clerkId.
          await tx.user.updateMany({
            where: { id: releaseUserId, clerkId, masks: { none: {} } },
            data: { clerkId: null },
          });
        }
        const claimed = await tx.user.updateMany({
          where: { id: guestId, clerkId: null },
          data: { clerkId },
        });
        if (claimed.count === 0) throw new GuestAlreadyClaimed();
      });
      return true;
    } catch (err) {
      if (err instanceof GuestAlreadyClaimed) return false;
      throw err;
    }
  },
};
