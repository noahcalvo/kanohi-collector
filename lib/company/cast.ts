import type { Character, CharacterId, CompanionId, CompanyMember, Worn } from "../types";

/** The mask you wake up in. No pack contains it, and it has no power. */
export const OLD_MASK: Worn = { mask_id: "6", color: "perriwinkle" };

type Eyes = Character["eyes"];
// A pale center shows behind every mask. The glow around it carries the color.
const eyes = (top: string, bottom: string, glow: string): Eyes => ({ center: [top, bottom], glow });

const toa = (
  id: CharacterId,
  name: string,
  region: string,
  color: string,
  ownMaskId: string,
  look: Eyes,
): Character => ({ id, name, kind: "toa", region, color, ownMaskId, eyes: look });

const turaga = (...args: Parameters<typeof toa>): Character => ({ ...toa(...args), kind: "turaga" });
const companion = (...args: Parameters<typeof toa>): Character => ({
  ...toa(...args),
  kind: "matoran",
});

/** You, then the Toa, then the Turaga, each in the order of their regions. The companions are last. */
export const CAST: readonly Character[] = [
  {
    id: "you",
    name: "You",
    kind: "you",
    region: null,
    color: null,
    ownMaskId: null,
    eyes: eyes("#fffaf0", "#ffe9c2", "255 226 170"),
  },
  toa("tahu", "Tahu", "Ta-Wahi", "red", "1", eyes("#ffd8c4", "#ff8a6b", "255 42 24")),
  toa("gali", "Gali", "Ga-Wahi", "blue", "2", eyes("#fffbe0", "#ffe46b", "255 205 30")),
  toa("lewa", "Lewa", "Le-Wahi", "green", "3", eyes("#f6ffe0", "#ccf56a", "150 230 20")),
  toa("pohatu", "Pohatu", "Po-Wahi", "brown", "4", eyes("#ffeeda", "#ffb766", "255 130 20")),
  toa("kopaka", "Kopaka", "Ko-Wahi", "white", "5", eyes("#eaf6ff", "#9fd4ff", "40 140 255")),
  toa("onua", "Onua", "Onu-Wahi", "black", "6", eyes("#e6ffe9", "#8df09a", "30 200 70")),
  turaga("vakama", "Vakama", "Ta-Wahi", "orange", "7", eyes("#fff3d6", "#ffc861", "255 165 20")),
  turaga("nokama", "Nokama", "Ga-Wahi", "perriwinkle", "8", eyes("#fffde8", "#fff0a0", "245 220 90")),
  turaga("matau", "Matau", "Le-Wahi", "lime", "9", eyes("#fbffdc", "#e0f268", "190 220 20")),
  turaga("onewa", "Onewa", "Po-Wahi", "tan", "10", eyes("#fff0e6", "#ffc9a3", "255 160 110")),
  turaga("nuju", "Nuju", "Ko-Wahi", "light gray", "12", eyes("#f1faff", "#c3e6fb", "110 190 240")),
  turaga("whenua", "Whenua", "Onu-Wahi", "dark gray", "11", eyes("#f0fff3", "#bdf0c8", "100 215 140")),
  companion("jaller", "Jaller", "Ta-Wahi", "yellow", "1", eyes("#ffe6c9", "#ffab66", "255 105 22")),
  companion("maku", "Maku", "Ga-Wahi", "blue", "7", eyes("#fffce4", "#fff288", "250 213 60")),
  companion("onepu", "Onepu", "Onu-Wahi", "purple", "6", eyes("#ebffee", "#a5f1b1", "65 208 105")),
];

/** Home reads across villages, then down. Each village keeps its cast order. */
export const HOME_VILLAGES = CAST.filter((c) => c.kind === "toa").map(({ region }) => ({
  region: region!,
  residents: CAST.filter((c) => c.region === region),
}));

export function character(id: CharacterId): Character {
  return CAST.find((c) => c.id === id)!;
}

/** A companion wears one mask, their own, in one color. */
export function isCompanion(id: CharacterId): id is CompanionId {
  return character(id).kind === "matoran";
}

/** The companion whose mask this is, if it's anyone's. */
export function companionOf(maskId: string, color: string): CompanionId | null {
  const found = CAST.find((c) => c.ownMaskId === maskId && c.color === color);
  return found && isCompanion(found.id) ? found.id : null;
}

/** False for a character saved by a newer version. */
export function isCharacter(id: string): id is CharacterId {
  return CAST.some((c) => c.id === id);
}

/** Puts a company in the order of the cast. */
export function inCastOrder(company: CompanyMember[]): CompanyMember[] {
  const place = (member: CompanyMember) => CAST.findIndex((c) => c.id === member.character);
  return [...company].sort((a, b) => place(a) - place(b));
}
