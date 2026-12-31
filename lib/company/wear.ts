import { randomUUID } from "crypto";
import { DAILY_PACK_ID } from "../constants";
import { colorTakenLine } from "../labels";
import type { GameStore } from "../store/gameStore";
import { prismaStore } from "../store/prismaStore";
import { pendingScenes } from "../story/scenes";
import { findShrine } from "../story/shrine";
import { syncStory } from "../story/sync";
import type { CharacterId, CompanyMember, UserMask, Worn } from "../types";
import { character } from "./cast";
import { unmet } from "./choices";
import { afterHandoff, wearable, yourColors } from "./rules";
import { saveCompany } from "./saveCompany";

/**
 * Gives someone in the company a mask, or takes yours off. The color only
 * counts for you: anyone else always wears their own.
 */
export async function wearMask(
  guest: boolean,
  userId: string,
  args: {
    character: CharacterId;
    maskId: string | null;
    color?: string;
    confirmPackLoss?: boolean;
  },
  store: GameStore = prismaStore,
): Promise<CompanyMember[]> {
  const user = await store.getOrCreateUser(guest, userId);
  await syncStory(user.id, store);

  return store.atomically(async (tx) => {
    // The same lock as a pack open, so neither works with the other's old values.
    const timer = await tx.lockUserPackProgress(user.id, DAILY_PACK_ID);
    const masks = await tx.getUserMasks(user.id);
    const company = await tx.getCompany(user.id);

    const changes = changesFor(args.character, args.maskId, args.color, company, masks);
    if (!Array.isArray(changes)) {
      // Whoever hasn't been shown arriving isn't named, as in what the screens offer.
      const strangers = unmet(pendingScenes(await tx.getStoryEntries(user.id)));
      const by = strangers.includes(changes.takenBy) ? "someone" : changes.takenBy;
      throw refusal(colorTakenLine(by, changes.color), 409);
    }
    // Someone a newer version saved keeps their mask, though they aren't in the company here.
    for (const worn of await tx.getUnknownWorn(user.id)) {
      if (changes.some((c) => c.worn?.mask_id === worn.mask_id && c.worn.color === worn.color)) {
        throw refusal(colorTakenLine("someone", worn.color), 409);
      }
    }
    const next = company.map(
      (member) => changes.find((change) => change.character === member.character) ?? member,
    );

    await saveCompany(tx, user.id, {
      timer,
      company,
      next,
      masks,
      confirmPackLoss: args.confirmPackLoss,
    });
    await tx.appendEvent({
      event_id: randomUUID(),
      user_id: user.id,
      type: "equip",
      payload: { character: args.character, mask_id: args.maskId },
      timestamp: new Date(),
    });
    await findShrine(user.id, await tx.getStoryEntries(user.id), tx);
    return next;
  });
}

/** Who ends up in something else. Or who has the color, if it isn't yours to give up. */
function changesFor(
  id: CharacterId,
  maskId: string | null,
  color: string | undefined,
  company: CompanyMember[],
  masks: UserMask[],
): CompanyMember[] | { takenBy: CharacterId; color: string } {
  const { name } = character(id);
  if (!company.some((member) => member.character === id)) {
    throw refusal("They haven't joined you yet.");
  }
  if (maskId === null) {
    if (id !== "you") throw refusal(`${name} always wears a mask.`);
    return [{ character: id, worn: null }];
  }
  const mask = masks.find((m) => m.mask_id === maskId && m.owned_count > 0);
  if (!mask) throw refusal("You don't have that mask yet.");

  const worn = id === "you" ? yourChoice(mask, color) : wearable(id, [mask])[0];
  if (!worn) throw refusal(`${name} can't wear that mask.`);
  const holder = company.find(
    (member) =>
      member.character !== id &&
      member.worn?.mask_id === worn.mask_id &&
      member.worn.color === worn.color,
  );
  if (!holder) return [{ character: id, worn }];
  if (holder.character !== "you") return { takenBy: holder.character, color: worn.color };
  return [
    { character: "you", worn: afterHandoff(mask) },
    { character: id, worn },
  ];
}

function yourChoice(mask: UserMask, color?: string): Worn {
  const colors = yourColors(mask);
  const look = color ?? colors[0];
  if (!colors.includes(look)) throw refusal("You haven't unlocked that color yet.");
  return { mask_id: mask.mask_id, color: look };
}

function refusal(message: string, statusCode = 400): Error {
  return Object.assign(new Error(message), { statusCode });
}
