import { randomUUID } from "crypto";
import { companyPowers } from "../buffs";
import { DAILY_PACK_ID, PACK_UNITS_PER_PACK } from "../constants";
import { packCap, packsLost, settleTimer, unitsAfterSwap } from "../packTimer";
import type { GameStore } from "../store/gameStore";
import { WORE_PAKARI, wearsPakari } from "../story/memories";
import type { CompanyMember, UserMask, UserPackProgress } from "../types";
import { isSame } from "./sets";

/**
 * Saves a changed company, with what the change does to the pack timer and to stored packs.
 * Call it inside `atomically`, with the lock held.
 */
export async function saveCompany(
  tx: GameStore,
  userId: string,
  {
    timer,
    company,
    next,
    masks,
    confirmPackLoss,
  }: {
    timer: UserPackProgress | undefined;
    company: CompanyMember[];
    /** Everyone in `company`, in what they wear after the change. */
    next: CompanyMember[];
    masks: UserMask[];
    confirmPackLoss?: boolean;
  },
): Promise<void> {
  if (timer) {
    const powers = companyPowers(company, masks);
    const cap = packCap(powers);
    const nextCap = packCap(companyPowers(next, masks));
    const settled = settleTimer(timer, powers);
    const stored = Math.floor(settled.fractional_units / PACK_UNITS_PER_PACK);
    const lost = packsLost(stored, cap, nextCap);
    if (lost > 0 && !confirmPackLoss) throw packLossWarning(stored, nextCap, lost);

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
        user_id: userId,
        type: "pack_trim",
        payload: { pack_id: DAILY_PACK_ID, next_pack_cap: nextCap, packs_lost: lost },
        timestamp: new Date(),
      });
    }
  }

  for (const change of inSavingOrder(company, next)) await tx.saveCompanyMember(userId, change);
  // Before the change too: one that was put on before this was saved may be coming off now.
  if (wearsPakari(company) || wearsPakari(next)) {
    await tx.addStoryEntries(userId, [WORE_PAKARI], new Date());
  }
}

/**
 * Whoever ends up in something else. No two may have the same mask, even for a moment, and only
 * you can trade one with someone: yours comes off first, and your next one goes on last.
 */
function inSavingOrder(company: CompanyMember[], next: CompanyMember[]): CompanyMember[] {
  const changed = next.filter(
    ({ character, worn }) =>
      !isSame(worn, company.find((member) => member.character === character)?.worn ?? null),
  );
  const you = changed.filter(({ character }) => character === "you");
  const others = changed.filter(({ character }) => character !== "you");
  if (you.length === 0 || others.length === 0) return changed;
  return [{ character: "you", worn: null }, ...others, ...you];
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
