import { prisma } from "../db/prisma";
import type { GuestUpgradeStore } from "../guestUpgrade";

// Thrown inside the transaction only to roll it back.
class GuestAlreadyClaimed extends Error {}

export const guestUpgradeStore: GuestUpgradeStore = {
  async findGuest(id) {
    return prisma.user.findUnique({ where: { id }, select: { clerkId: true } });
  },

  async findAccount(clerkId) {
    const account = await prisma.user.findUnique({
      where: { clerkId },
      select: { id: true, masks: { select: { id: true }, take: 1 } },
    });
    return account
      ? { id: account.id, hasCollection: account.masks.length > 0 }
      : null;
  },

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
