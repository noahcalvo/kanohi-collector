import { randomUUID } from "crypto";
import { companyPowers } from "../buffs";
import { DAILY_PACK_ID, PACK_UNITS_PER_PACK } from "../constants";
import { colorTakenLine } from "../labels";
import { packCap, packsLost, settleTimer, unitsAfterSwap } from "../packTimer";
import type { GameStore } from "../store/gameStore";
import { prismaStore } from "../store/prismaStore";
import { WORE_PAKARI, wearsPakari } from "../story/memories";
import { pendingScenes } from "../story/scenes";
import { syncStory } from "../story/sync";
import type { CharacterId, CompanyMember, UserMask, Worn } from "../types";
import { character } from "./cast";
import { unmet } from "./choices";
import { afterHandoff, wearable, yourColors } from "./rules";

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

    if (timer) {
      const powers = companyPowers(company, masks);
      const cap = packCap(powers);
      const nextCap = packCap(companyPowers(next, masks));
      const settled = settleTimer(timer, powers);
      const stored = Math.floor(settled.fractional_units / PACK_UNITS_PER_PACK);
      const lost = packsLost(stored, cap, nextCap);
      if (lost > 0 && !args.confirmPackLoss) throw packLossWarning(stored, nextCap, lost);

      await tx.upsertUserPackProgress({
        ...settled,
        fractional_units: unitsAfterSwap(
          settled.fractional_units,
          cap * PACK_UNITS_PER_PACK,
          nextCap * PACK_UNITS_PER_PACK,
        ),
      });
      if (lost > 0) {
        await tx.appendEvent({
          event_id: randomUUID(),
          user_id: user.id,
          type: "pack_trim",
          payload: { pack_id: DAILY_PACK_ID, next_pack_cap: nextCap, packs_lost: lost },
          timestamp: new Date(),
        });
      }
    }

    for (const change of changes) await tx.saveCompanyMember(user.id, change);
    // Before the change too: one that was put on before this was saved may be coming off now.
    if (wearsPakari(company) || wearsPakari(next)) {
      await tx.addStoryEntries(user.id, [WORE_PAKARI], new Date());
    }
    await tx.appendEvent({
      event_id: randomUUID(),
      user_id: user.id,
      type: "equip",
      payload: { character: args.character, mask_id: args.maskId },
      timestamp: new Date(),
    });
    return next;
  });
}

/**
 * Who ends up in something else, in the order to save them: a mask is given up
 * before it's taken. Or who has the color, if it isn't yours to give up.
 */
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

function packLossWarning(stored: number, nextCap: number, lost: number): Error {
  return Object.assign(
    new Error(
      `This change reduces your pack storage to ${nextCap}. You currently have ${stored} packs stored. Confirm to lose ${lost} pack${lost === 1 ? "" : "s"}.`,
    ),
    {
      statusCode: 409,
      extra: {
        code: "PACK_STORAGE_TRIM_CONFIRM",
        stored_packs: stored,
        next_pack_cap: nextCap,
        excess_packs: lost,
      },
    },
  );
}
