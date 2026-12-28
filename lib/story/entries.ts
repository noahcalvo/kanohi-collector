import { CAST } from "../company/cast";
import { favor, fullPowerAt } from "../company/rules";
import { masks as maskDefs } from "../staticData";
import type { OwnedMask, Rarity } from "../types";

type Rule = [key: string, reached: (masks: OwnedMask[]) => boolean];

const VAHI = "13";
const GOLDEN_AT = 6;
const LEVELS: Record<Rarity, number[]> = { COMMON: [5, 6, 7, 8, 10], RARE: [2, 3, 5], MYTHIC: [] };

const friends = CAST.filter((c) => c.kind !== "you");
const toa = CAST.filter((c) => c.kind === "toa");
const collectable = maskDefs.filter((def) => def.base_rarity !== "MYTHIC");
const mask = (masks: OwnedMask[], id: string) =>
  masks.find((m) => m.mask_id === id && m.owned_count > 0);
const isGolden = (id: (typeof toa)[number]["id"], masks: OwnedMask[]) =>
  favor(id, masks) >= GOLDEN_AT;

const allOf = (key: string, rarity: Rarity): Rule => [
  key,
  (masks) =>
    maskDefs.every((def) => def.base_rarity !== rarity || mask(masks, def.mask_id) !== undefined),
];

/** Every moment of the story and when it's reached, judged only from a player's masks. */
const RULES: Rule[] = [
  ...friends.map(({ id }): Rule => [`joined:${id}`, (masks) => favor(id, masks) > 0]),
  [
    "light",
    (masks) => mask(masks, VAHI) !== undefined || toa.some(({ id }) => isGolden(id, masks)),
  ],
  ...friends.map(({ id }): Rule => [`full:${id}`, (masks) => favor(id, masks) >= fullPowerAt(id)!]),
  ...toa.map(({ id }): Rule => [`golden:${id}`, (masks) => isGolden(id, masks)]),
  allOf("all-commons", "COMMON"),
  allOf("all-rares", "RARE"),
  // Every Toa could wear it, or every Turaga.
  ...collectable.map(({ mask_id }): Rule => [
    `colors:${mask_id}`,
    (masks) => {
      const own = mask(masks, mask_id);
      return own !== undefined && friends.filter(({ id }) => favor(id, [own]) > 0).length === 6;
    },
  ]),
  ...collectable.reduce<Rule[]>(
    (rules, { mask_id, base_rarity }) => [
      ...rules,
      ...LEVELS[base_rarity].map((level): Rule => [
        `level:${mask_id}:${level}`,
        (masks) => (mask(masks, mask_id)?.level ?? 0) >= level,
      ]),
    ],
    [],
  ),
];

export const ALL_ENTRIES: string[] = RULES.map(([key]) => key);

export function reachedEntries(masks: OwnedMask[]): string[] {
  return RULES.filter(([, reached]) => reached(masks)).map(([key]) => key);
}
