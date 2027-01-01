import { randomUUID } from "crypto";
import { DAILY_PACK_ID } from "../constants";
import type { GameStore } from "../store/gameStore";
import { prismaStore } from "../store/prismaStore";
import { SHRINE } from "../story/shrine";
import { syncStory } from "../story/sync";
import type { CompanyMember, UserPackProgress } from "../types";
import { saveCompany } from "./saveCompany";
import { companyIn } from "./sets";

/** Keeps what the whole company wears now, in place of what was saved there. */
export async function saveSet(
  guest: boolean,
  userId: string,
  place: number,
  store: GameStore = prismaStore,
): Promise<void> {
  await atShrine(guest, userId, store, async (tx, id) => {
    await tx.saveSavedSet(id, place, await tx.getCompany(id));
    // Whoever saves here has seen the scene, even if the page couldn't say so. Without this
    // it would play again, with the places looking empty after it.
    await tx.markStorySeen(id, [SHRINE], new Date());
    await record(tx, id, "save_set", place);
  });
}

/** Puts a saved set on everyone at once, or on nobody. Answers with the whole company. */
export async function wearSet(
  guest: boolean,
  userId: string,
  { place, confirmPackLoss }: { place: number; confirmPackLoss?: boolean },
  store: GameStore = prismaStore,
): Promise<CompanyMember[]> {
  return atShrine(guest, userId, store, async (tx, id, timer) => {
    const set = (await tx.getSavedSets(id))[place];
    if (!set) throw refusal("Nothing is saved here.");
    const masks = await tx.getUserMasks(id);
    const company = await tx.getCompany(id);
    const next = companyIn(set, company, masks, await tx.getUnknownWorn(id));
    await saveCompany(tx, id, { timer, company, next, masks, confirmPackLoss });
    await record(tx, id, "wear_set", place);
    return next;
  });
}

/** Runs the work under the player's lock, once they've found the shrine. */
async function atShrine<T>(
  guest: boolean,
  userId: string,
  store: GameStore,
  work: (tx: GameStore, id: string, timer: UserPackProgress | undefined) => Promise<T>,
): Promise<T> {
  const { id } = await store.getOrCreateUser(guest, userId);
  const { entries } = await syncStory(id, store);
  // Its scene may not be marked as seen yet: the page says so in a request of its own.
  if (!entries.some(({ key }) => key === SHRINE)) {
    throw refusal("The shrine hasn't been found.");
  }
  return store.atomically(async (tx) => {
    // The same lock as a pack open, so neither works with the other's old values.
    const timer = await tx.lockUserPackProgress(id, DAILY_PACK_ID);
    return work(tx, id, timer);
  });
}

/** Not an "equip": those are counted as changes of masks. */
function record(tx: GameStore, userId: string, type: "save_set" | "wear_set", place: number) {
  return tx.appendEvent({
    event_id: randomUUID(),
    user_id: userId,
    type,
    payload: { place },
    timestamp: new Date(),
  });
}

/** For developers: no button leads here. */
function refusal(message: string): Error {
  return Object.assign(new Error(message), { statusCode: 400 });
}
