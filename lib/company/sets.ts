import { SAVED_SETS } from "../constants";
import type { CompanyMember, OwnedMask, Worn } from "../types";
import { isCharacter, isCompanion } from "./cast";
import type { CompanyView } from "./choices";
import { afterHandoff, wearable, yourColors } from "./rules";

/** A saved set, or null if it can't be read. Characters this version doesn't know are left out. */
export function readSet(saved: unknown): CompanyMember[] | null {
  if (!Array.isArray(saved)) return null;
  const set = saved.reduce<CompanyMember[]>((list, entry) => {
    const member = readMember(entry);
    return member ? [...list, member] : list;
  }, []);
  // Every real one has you.
  return set.some(({ character }) => character === "you") ? set : null;
}

/** One for each place, null where nothing readable is saved. A place there isn't is ignored. */
export function readSets(rows: { place: number; worn: unknown }[]): (CompanyMember[] | null)[] {
  return Array.from({ length: SAVED_SETS }, (_, place) =>
    readSet(rows.find((row) => row.place === place)?.worn),
  );
}

/** The place an address names, or null if there's no such place. */
export function placeFrom(name: string): number | null {
  const place = Array.from({ length: SAVED_SETS }, (_, i) => String(i)).indexOf(name);
  return place < 0 ? null : place;
}

function readMember(entry: unknown): CompanyMember | null {
  const { character, worn } = (entry ?? {}) as { character?: unknown; worn?: unknown };
  if (typeof character !== "string" || !isCharacter(character)) return null;
  if (worn === null) return { character, worn: null };
  const { mask_id, color } = (worn ?? {}) as { mask_id?: unknown; color?: unknown };
  if (typeof mask_id !== "string" || typeof color !== "string") return null;
  return { character, worn: { mask_id, color } };
}

/**
 * What everyone would wear, for the whole company and in its order. `unknownWorn` is what a
 * newer version's characters have on.
 */
export function companyIn(
  set: CompanyMember[],
  company: CompanyMember[],
  masks: OwnedMask[],
  unknownWorn: Worn[] = [],
): CompanyMember[] {
  const others = company
    .filter(({ character }) => character !== "you")
    .map((member) => friendIn(set, member, masks, unknownWorn));
  const taken = [...others.map(({ worn }) => worn), ...unknownWorn];
  return company.map((member) =>
    member.character === "you"
      ? { ...member, worn: yoursIn(set, member, masks, taken) }
      : others.find(({ character }) => character === member.character)!,
  );
}

function friendIn(
  set: CompanyMember[],
  member: CompanyMember,
  masks: OwnedMask[],
  unknownWorn: Worn[],
): CompanyMember {
  // A companion only has their own mask.
  if (isCompanion(member.character)) return member;
  const saved = set.find(({ character }) => character === member.character)?.worn;
  if (!saved || unknownWorn.some((worn) => isSame(worn, saved))) return member;
  const canWear = wearable(member.character, masks).some((worn) => isSame(worn, saved));
  return canWear ? { ...member, worn: saved } : member;
}

/** The others come first: if one of them has your mask in that color, you change. */
function yoursIn(
  set: CompanyMember[],
  you: CompanyMember,
  masks: OwnedMask[],
  taken: (Worn | null)[],
): Worn | null {
  const ownedMask = ({ mask_id }: Worn) =>
    masks.find((mask) => mask.mask_id === mask_id && mask.owned_count > 0);
  const isTaken = (worn: Worn) => taken.some((other) => isSame(other, worn));

  const saved = set.find(({ character }) => character === "you");
  const savedMask = saved?.worn && ownedMask(saved.worn);
  const canWear =
    saved && (!saved.worn || (savedMask && yourColors(savedMask).includes(saved.worn.color)));
  const worn = canWear ? saved.worn : you.worn;
  if (!worn || !isTaken(worn)) return worn;

  const mask = ownedMask(worn);
  const instead = mask ? afterHandoff(mask) : null;
  return instead && !isTaken(instead) ? instead : null;
}

/** Wearing it would change nothing. */
export function isWorn(
  set: CompanyMember[],
  company: CompanyMember[],
  masks: OwnedMask[],
): boolean {
  return companyIn(set, company, masks).every((member, i) => isSame(member.worn, company[i].worn));
}

/** What the popup shows of a set: only who is in it and has been met, in what they'd really wear. */
export function setView<M extends OwnedMask>(
  set: CompanyMember[],
  view: CompanyView<M>,
): CompanyView<M> {
  const shown = companyIn(set, view.company, view.masks).filter(
    ({ character }) =>
      set.some((member) => member.character === character) && !view.unmet.includes(character),
  );
  return { ...view, company: shown };
}

/** Whether two characters would have the same mask in the same color, or both the old one. */
export function isSame(a: Worn | null, b: Worn | null): boolean {
  return a?.mask_id === b?.mask_id && a?.color === b?.color;
}
