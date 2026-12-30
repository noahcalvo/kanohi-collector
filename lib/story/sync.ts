import { addPowers, companyPowers } from "../buffs";
import { computeMaskBuffValue } from "../clientConstants";
import { CAST, inCastOrder, isCompanion } from "../company/cast";
import { afterHandoff, favor, powerShare, wearable } from "../company/rules";
import { DAILY_PACK_ID } from "../constants";
import { applyLeveling } from "../levelGain";
import { settleTimer } from "../packTimer";
import { masks as maskDefs } from "../staticData";
import type { GameStore } from "../store/gameStore";
import type {
  BuffTotals,
  CharacterId,
  CompanyMember,
  OwnedMask,
  StoryEntry,
  UserMask,
  Worn,
} from "../types";
import { reachedEntries } from "./entries";
import { milestones } from "./milestones";

export interface Story {
  masks: UserMask[];
  company: CompanyMember[];
  entries: StoryEntry[];
}

/**
 * A player's masks, company and story, brought up to date. The first visit sets
 * up the company from the two old equipment slots. After that, whoever has been
 * found joins, wearing the first of the `brought` masks they can.
 */
export async function syncStory(
  userId: string,
  store: GameStore,
  brought: Worn[] = [],
  hasAccount = false,
): Promise<Story> {
  const story = await readStory(userId, store);
  if (
    hasStarted(story) &&
    !story.masks.some((mask) => withSavedProgress(mask) !== mask) &&
    missingMoments(story, hasAccount).length === 0
  ) return story;

  return store.atomically(async (tx) => {
    // Every pack open and change of masks takes this lock too. Someone may have
    // finished this work while we waited for it, so look again.
    const timer = await tx.lockUserPackProgress(userId, DAILY_PACK_ID);
    const current = await readStory(userId, tx);
    // A lower cost can unlock a level without a pull. Recheck under the pack lock
    // and include those levels in this visit's gifts, even for an existing company.
    for (let i = 0; i < current.masks.length; i++) {
      const mask = current.masks[i];
      const updated = withSavedProgress(mask);
      if (updated === mask) continue;
      await tx.upsertUserMask(updated);
      current.masks[i] = updated;
    }
    const missing = missingMoments(current, hasAccount);

    if (!hasStarted(current)) {
      if (timer) await tx.upsertUserPackProgress(settleTimer(timer, oldSlotPowers(current.masks)));
      for (const member of fromOldSlots(current.masks)) await tx.saveCompanyMember(userId, member);
      await tx.addStoryEntries(userId, missing, null);
    } else if (missing.length > 0) {
      const joining = arrivals(current, brought);
      const yours = current.company.find((member) => member.character === "you")!.worn;
      const next = yoursBeside(yours, joining, current.masks);
      if (next !== yours) {
        // Storage can shrink with it. Settled first, as on a first visit, no pack is lost.
        const powers = companyPowers(current.company, current.masks);
        if (timer) await tx.upsertUserPackProgress(settleTimer(timer, powers));
        // A mask is given up before it's taken.
        await tx.saveCompanyMember(userId, { character: "you", worn: next });
      }
      for (const member of joining) await tx.saveCompanyMember(userId, member);
      await tx.addStoryEntries(userId, missing, new Date());
    }
    return readStory(userId, tx);
  });
}

function withSavedProgress(mask: UserMask): UserMask {
  if (mask.owned_count <= 0 || !mask.essence) return mask;
  const def = maskDefs.find((m) => m.mask_id === mask.mask_id);
  return def ? applyLeveling(mask, def.base_rarity) : mask;
}

/** A player's masks, company and story, as they were saved. */
export async function readStory(userId: string, store: GameStore): Promise<Story> {
  const [masks, company, entries] = await Promise.all([
    store.getUserMasks(userId),
    store.getCompany(userId),
    store.getStoryEntries(userId),
  ]);
  return { masks, company, entries };
}

function hasStarted({ company }: Story): boolean {
  return company.some((member) => member.character === "you");
}

function missingMoments({ masks, entries }: Story, hasAccount: boolean): string[] {
  const reached = reachedEntries(masks);
  return [...reached, ...milestones(masks, reached, hasAccount)].filter(
    (key) => !entries.some((entry) => entry.key === key),
  );
}

// --- arriving ---

/** Everyone who has been found but isn't here yet, dressed. */
function arrivals({ masks, company }: Story, brought: Worn[]): CompanyMember[] {
  return CAST.filter(
    ({ id }) => favor(id, masks) > 0 && !company.some((member) => member.character === id),
  ).map(({ id }) => ({ character: id, worn: arrivesIn(id, masks, brought) }));
}

function arrivesIn(id: CharacterId, masks: OwnedMask[], brought: Worn[]): Worn {
  const options = wearable(id, masks);
  const { ownMaskId } = CAST.find((c) => c.id === id)!;
  const level = ({ mask_id }: Worn) => masks.find((m) => m.mask_id === mask_id)!.level;
  return (
    brought.find((mask) => options.some((option) => isSame(mask, option))) ??
    options.find((option) => option.mask_id === ownMaskId) ??
    options.reduce((best, option) => (level(option) > level(best) ? option : best))
  );
}

/** What you wear beside the others: if one of them has yours, you step off it. */
function yoursBeside(yours: Worn | null, others: CompanyMember[], masks: UserMask[]): Worn | null {
  if (!yours || !others.some(({ worn }) => worn && isSame(worn, yours))) return yours;
  return afterHandoff(masks.find((mask) => mask.mask_id === yours.mask_id)!);
}

function isSame(a: Worn, b: Worn): boolean {
  return a.mask_id === b.mask_id && a.color === b.color;
}

// --- the two old slots ---

const OLD_SLOTS = [
  { slot: "TOA", share: 1 },
  { slot: "TURAGA", share: 0.5 },
] as const;

function oldSlotPowers(masks: UserMask[]): BuffTotals {
  return addPowers(
    OLD_SLOTS.reduce<Parameters<typeof addPowers>[0]>(
      (worn, { slot, share }) => [
        ...worn,
        ...masks
          .filter((m) => m.equipped_slot === slot)
          .map(({ mask_id, level }) => {
            const base = maskDefs.find((m) => m.mask_id === mask_id)?.buff_base_value ?? 0;
            return { mask_id, value: computeMaskBuffValue(base, level, share) };
          }),
      ],
      [],
    ),
  );
}

/** The company a player starts with: each mask they wore goes to whoever gives it the most power. */
export function fromOldSlots(masks: UserMask[]): CompanyMember[] {
  const placed = OLD_SLOTS.reduce<CompanyMember[]>((company, { slot }) => {
    const mask = masks.find((m) => m.equipped_slot === slot && m.owned_count > 0);
    const wearer = mask && bestWearer(mask, masks, company);
    return wearer ? [...company, wearer] : company;
  }, []);
  const company = [
    ...placed,
    ...arrivals({ masks, company: placed, entries: [] }, []),
  ];

  const yours = company.find((member) => member.character === "you")?.worn ?? null;
  const others = company.filter((member) => member.character !== "you");
  return inCastOrder([
    ...others,
    { character: "you", worn: yoursBeside(yours, others, masks) },
  ]);
}

function bestWearer(
  mask: UserMask,
  masks: UserMask[],
  company: CompanyMember[],
): CompanyMember | undefined {
  const def = maskDefs.find((m) => m.mask_id === mask.mask_id);
  // A Mythic comes in one color, though older rows can still say gray.
  const look = def?.base_rarity === "MYTHIC" ? def.original_color : mask.equipped_color;
  const rank = ({ character, worn }: CompanyMember) => [
    powerShare(character, mask.mask_id, masks),
    character !== "you" && worn!.color === look ? 1 : 0,
    character === "you" ? 1 : 0,
  ];
  // An old slot was never a companion's: they come with their own color.
  return CAST.filter(
    ({ id }) => !isCompanion(id) && !company.some((member) => member.character === id),
  )
    .reduce<CompanyMember[]>((free, { id }) => {
      const worn =
        id === "you" ? { mask_id: mask.mask_id, color: look } : wearable(id, [mask])[0];
      return worn ? [...free, { character: id, worn }] : free;
    }, [])
    .reduce<CompanyMember | undefined>((best, candidate) => {
      if (!best) return candidate;
      const [a, b] = [rank(candidate), rank(best)];
      const decides = a.findIndex((value, i) => value !== b[i]);
      return decides >= 0 && a[decides] > b[decides] ? candidate : best;
    }, undefined);
}
