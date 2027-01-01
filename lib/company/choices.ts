import { addPowers } from "../buffs";
import { FAVORITE_STEP, POWER_LIMITS } from "../constants";
import { maskValue } from "../favorites";
import { masks as maskDefs } from "../staticData";
import type { CharacterId, CompanyMember, OwnedMask, Scene, Worn } from "../types";
import { CAST, character, isCompanion } from "./cast";
import { afterHandoff, powerGiven, powerShare, wearable, yourColors } from "./rules";

/** Someone in the company. It's "someone" while the player hasn't met them on screen. */
export type Known = CharacterId | "someone";

/** What the screens know about who wears what. */
export interface CompanyView<M extends OwnedMask = OwnedMask> {
  company: CompanyMember[];
  masks: M[];
  /** Joined, but their arrival hasn't been shown yet. */
  unmet: CharacterId[];
  /** The player can have favorite masks, so Discovery is told as those. */
  hasFavorites?: boolean;
  /** They explore a region where something is still missing, see lib/exploration/view.ts. */
  lacking?: boolean;
}

export interface WearChoice {
  character: CharacterId;
  now: Worn | null;
  next: Worn;
  share: 1 | 0.5;
  /** What the mask would give, before limits. */
  value: number;
  wearingIt: boolean;
  /** Who has the color you picked, so you'd get a different one. */
  colorTakenBy: Known | null;
  /** What you'd wear if you gave this one to a friend. */
  yourFallback: "gray" | "old" | null;
  /** Who already brings this power to its limit, so this mask would add nothing. */
  limitThanksTo: Known[];
}

/** Whoever a mask can be offered to: friends in the order of the cast, then you. No companion. */
export function wearChoices({
  maskId,
  look,
  company,
  masks,
  unmet,
  hasFavorites = false,
}: CompanyView & { maskId: string; look: string }): WearChoice[] {
  const mask = masks.find((m) => m.mask_id === maskId && m.owned_count > 0);
  const def = maskDefs.find((m) => m.mask_id === maskId);
  if (!mask || !def) return [];
  const known = (id: CharacterId): Known => (unmet.includes(id) ? "someone" : id);
  const yours = company.find((m) => m.character === "you")?.worn ?? null;
  const free = freeColors(maskId, company, masks);
  // Undefined when friends wear every color you have of it.
  const yourPick = free.includes(look) ? look : free[0];

  return CAST.filter(({ id }) => !unmet.includes(id) && !isCompanion(id))
    .reduce<WearChoice[]>((choices, { id }) => {
      const member = company.find((m) => m.character === id);
      const color = id === "you" ? yourPick : wearable(id, [mask])[0]?.color;
      if (!member || color === undefined) return choices;

      const holder = id === "you" ? wearerOf({ mask_id: maskId, color: look }, company) : null;
      const next = { mask_id: maskId, color };
      const handoff = id !== "you" && isSame(yours, next);
      const share = powerShare(id, maskId, masks);
      return [
        ...choices,
        {
          character: id,
          now: member.worn,
          next,
          share,
          value: maskValue(maskId, mask.level, { share, hasFavorites }),
          wearingIt: isSame(member.worn, next),
          colorTakenBy: holder && known(holder),
          yourFallback: handoff ? (afterHandoff(mask) ? "gray" : "old") : null,
          // Discovery's limit says nothing about favorites.
          limitThanksTo:
            hasFavorites && maskId in FAVORITE_STEP
              ? []
              : atLimitWithout(id, maskId, company, masks).map(known).filter(isFirst),
        },
      ];
    }, [])
    .sort((a, b) => Number(a.character === "you") - Number(b.character === "you"));
}

/** The colors you can put on a mask now: not the ones someone else is wearing. */
export function freeColors(maskId: string, company: CompanyMember[], masks: OwnedMask[]): string[] {
  const mask = masks.find((m) => m.mask_id === maskId && m.owned_count > 0);
  if (!mask) return [];
  return yourColors(mask).filter((color) => !wearerOf({ mask_id: maskId, color }, company));
}

/** Who has joined without the player having seen it yet. */
export function unmet(scenes: Scene[]): CharacterId[] {
  return scenes.reduce<CharacterId[]>(
    (list, { kind, characters }) => (kind === "full-power" ? list : [...list, ...characters]),
    [],
  );
}

/** Whoever a mask belonged to has joined, but still has to introduce themselves. */
export function bearerUnmet(maskId: string, { unmet: strangers }: Pick<CompanyView, "unmet">): boolean {
  // A companion only wears a copy: the mask was never theirs.
  return strangers.some((id) => !isCompanion(id) && character(id).ownMaskId === maskId);
}

/** Who wears a mask in any color, with you last. */
export function wearersOf(maskId: string, { company, unmet: strangers }: CompanyView): Known[] {
  const wearers = company.filter((m) => m.worn?.mask_id === maskId).map((m) => m.character);
  return [...wearers.filter((id) => id !== "you"), ...wearers.filter((id) => id === "you")]
    .map((id): Known => (strangers.includes(id) ? "someone" : id))
    .filter(isFirst);
}

/** Who else wears exactly this mask. */
function wearerOf(worn: Worn, company: CompanyMember[]): CharacterId | null {
  return (
    company.find((m) => m.character !== "you" && isSame(m.worn, worn))?.character ?? null
  );
}

/** Everyone else giving this mask's power, if they reach its limit between them. Companions aren't counted. */
function atLimitWithout(
  id: CharacterId,
  maskId: string,
  company: CompanyMember[],
  masks: OwnedMask[],
): CharacterId[] {
  const buff = (mask_id: string) => maskDefs.find((m) => m.mask_id === mask_id)?.buff_type;
  const type = buff(maskId);
  const limit = type && POWER_LIMITS[type];
  if (!limit) return [];
  const givers = company.filter(
    (m) =>
      m.character !== id &&
      !isCompanion(m.character) &&
      m.worn !== null &&
      buff(m.worn.mask_id) === type,
  );
  const powers = addPowers(
    givers.map(({ character, worn }) => {
      const { mask_id } = worn!;
      const level = masks.find((m) => m.mask_id === mask_id)?.level ?? 0;
      return { mask_id, value: powerGiven(character, { mask_id, level }, masks) };
    }),
  );
  // Only this power is in there. Adding up tenths can fall just short.
  const total = Object.values(powers).reduce((sum: number, value: number) => sum + value, 0);
  return total >= limit - 1e-9 ? givers.map((m) => m.character) : [];
}

function isSame(a: Worn | null, b: Worn): boolean {
  return a !== null && a.mask_id === b.mask_id && a.color === b.color;
}

function isFirst<T>(item: T, index: number, list: T[]): boolean {
  return list.indexOf(item) === index;
}
