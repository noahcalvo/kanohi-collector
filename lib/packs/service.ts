import type { Prisma } from "@prisma/client";
import { openPackForUser } from "@/lib/engine";
import { log } from "@/lib/logger";
import { replayPackOpen, reservePackOpen, savePulls } from "@/lib/packs/reserve";
import { createPrismaStore } from "@/lib/store/prismaStore";
import type { OpenResult } from "@/lib/types";

export type PackActor = {
  isGuest: boolean;
  userId: string;
};

const PER_USER_RATE_LIMIT_WINDOW_MS = 1_000;

export async function openPackPayload(
  tx: Prisma.TransactionClient,
  actor: PackActor,
  args: {
    packId: string;
    clientRequestId: string;
    requestId?: string;
  },
): Promise<OpenResult> {
  const store = createPrismaStore(tx);
  const user = await store.getOrCreateUser(actor.isGuest, actor.userId);

  // 1) Claim the idempotency key. If it already opened a pack, replay that one.
  // This comes before the rate limit, so a retry is never limited by its own pack.
  // Seed is server-generated; stored for audit/debug.
  const key = { userId: user.id, clientRequestId: args.clientRequestId };
  const seed = `${user.id}-${Date.now()}-${process.env.GLOBAL_SEED_SALT ?? "kanohi-server-salt"}`;
  const packOpenId = await reservePackOpen(tx, { ...key, packId: args.packId, seed });
  if (!packOpenId) {
    log.info("[packOpen] replaying an opened pack", { requestId: args.requestId });
    return replayPackOpen(tx, key);
  }

  // 2) Simple per-user rate limit (best-effort): reject burst spam.
  // Throwing here or below rolls the claim back too.
  const windowStart = new Date(Date.now() - PER_USER_RATE_LIMIT_WINDOW_MS);
  const recent = await tx.packOpen.findFirst({
    where: {
      userId: user.id,
      id: { not: packOpenId },
      createdAt: { gt: windowStart },
    },
    select: { id: true },
  });
  if (recent) {
    throw Object.assign(new Error("Too many requests"), { statusCode: 429 });
  }

  // 3) Run the server-side draw + persistence using the same transaction.
  const openResult = await openPackForUser(user, args.packId, { seed }, store);

  // 4) Persist pulls for deterministic replay.
  await savePulls(tx, packOpenId, openResult);

  return openResult;
}
