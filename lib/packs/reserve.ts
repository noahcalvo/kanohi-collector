import type { Prisma } from "@prisma/client";
import { buildOpenResultReplay } from "@/lib/packs/replay";
import type { OpenResult } from "@/lib/types";

type PackOpenKey = { userId: string; clientRequestId: string };

/**
 * Claims a request id for a new pack open and returns the new row's id, or null if
 * that id has already opened a pack. If another request with the same id is still
 * running, this waits for it: null if it commits, a claim if it rolls back.
 *
 * Skips duplicates rather than catching the unique-key error, because Postgres
 * refuses every later query in a transaction once a statement has failed.
 */
export async function reservePackOpen(
  tx: Prisma.TransactionClient,
  data: PackOpenKey & { packId: string; seed: string },
): Promise<string | null> {
  const [row] = await tx.packOpen.createManyAndReturn({
    data: [data],
    skipDuplicates: true,
    select: { id: true },
  });
  return row?.id ?? null;
}

/** Gives a claimed request id back, for the choice that follows a look. */
export async function releasePackOpen(tx: Prisma.TransactionClient, id: string): Promise<void> {
  await tx.packOpen.delete({ where: { id } });
}

/** The result of a pack that was already opened with this request id. */
export async function replayPackOpen(
  tx: Prisma.TransactionClient,
  key: PackOpenKey,
): Promise<OpenResult> {
  const { pulls, pityCounterAfter } = await tx.packOpen.findUniqueOrThrow({
    where: { userId_clientRequestId: key },
    select: { pityCounterAfter: true, pulls: true },
  });
  return buildOpenResultReplay(pulls, pityCounterAfter ?? 0);
}
