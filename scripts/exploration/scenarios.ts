import { noBuffs } from "../../lib/buffs";
import { newUserMask, seededRandom } from "../../lib/draw";
import { getAvailableColors } from "../../lib/maskColors";
import { masks as maskDefs } from "../../lib/staticData";
import { ALLIES } from "../../lib/story/milestones";
import type { UserMask } from "../../lib/types";
import {
  DEFAULTS,
  commonSides,
  copyPlayer,
  dayOf,
  finishedVillages,
  levelsOf,
  newPlayer,
  openStoredPack,
  playUntil,
  raresFound,
  type Mode,
  type Options,
  type PairAtFinish,
  type Player,
} from "./player";
import { isFinished, pickExploring, type Ceiling, type Promotion } from "./rules";

// --- from the sixth alliance on ---

export const MODES: { name: string; mode: Mode }[] = [
  { name: "current", mode: "current" },
  { name: "search", mode: { promotion: "none", ceiling: 800 } },
  { name: "promotion", mode: { promotion: "scaled", ceiling: 800 } },
];

const NOTHING: Partial<Options> = { company: "none", gifts: false, vahi: false, favorites: "none" };

export interface Scenario {
  name: string;
  options: Partial<Options>;
  /** The day exploration arrives, for someone who has played since before it. */
  shipsOn?: number;
}

export const SCENARIOS: Scenario[] = [
  { name: "Strong company (base)", options: {} },
  { name: "Base, no gifts", options: { gifts: false } },
  { name: "Base, no Vahi", options: { vahi: false } },
  { name: "Base, X-ray", options: { xray: true } },
  { name: "Base, changing favorites", options: { favorites: "changing" } },
  { name: "Base, no favorites", options: { favorites: "none" } },
  { name: "Base, random region order", options: { region: "random" } },
  { name: "Base, new region each visit", options: { region: "hop" } },
  { name: "Base, one visit a day", options: { visits: [19] } },
  { name: "Base, veteran of 45 days", options: {}, shipsOn: 45 },
  { name: "Base, veteran of 180 days", options: {}, shipsOn: 180 },
  { name: "No powers, gifts and Vahi", options: { company: "none", favorites: "none" } },
  { name: "No powers, veteran of 180 days", options: { company: "none", favorites: "none" }, shipsOn: 180 },
  { name: "Nothing at all", options: NOTHING },
  { name: "Nothing, veteran of 365 days", options: NOTHING, shipsOn: 365 },
];

/** Snapshots, in ordinary packs after exploration arrives. */
export const LOOKS = [100, 300] as const;
/** Nobody is followed further than this. */
const HORIZON = 6000;
const AFTER = ["villages:1", "villages:6", "full-toa:1", "full-all", "golden:1", "golden:6"] as const;
const COMPANIONS = ["jaller", "onepu", "maku"] as const;

export interface StartRow {
  day: number;
  packs: number;
  commonSides: number;
  rares: number;
  villages: number;
  golden: number;
  hidden: number[];
  levels: [number, number];
}

export interface RunRow {
  /** Packs, then days, after the start. Null if it took longer than anyone was followed. */
  after: Record<string, [number, number] | null>;
  looks: { villages: number; hidden: number[]; levels: [number, number]; rares: number }[];
  pairs: PairAtFinish[];
}

const levels = (player: Player): [number, number] => [levelsOf(player, "COMMON"), levelsOf(player, "RARE")];
const hidden = (player: Player) => COMPANIONS.map((id) => (player.marks[id] ? 1 : 0));

export async function runScenario(
  { options, shipsOn = 0 }: Scenario,
  id: string,
): Promise<{ start: StartRow; runs: RunRow[] }> {
  const player = newPlayer(id, { ...DEFAULTS, ...options });
  await playUntil(player, "current", (p) => p.marks.allies !== undefined && dayOf(p) >= shipsOn);
  const start: StartRow = {
    day: player.marks.allies.day,
    packs: player.marks.allies.packs,
    commonSides: commonSides(player),
    rares: raresFound(player),
    villages: finishedVillages(player),
    golden: Object.keys(player.marks).filter((key) => key.startsWith("golden:")).length,
    hidden: hidden(player),
    levels: levels(player),
  };

  const runs: RunRow[] = [];
  for (const { mode } of MODES) {
    const run = copyPlayer(player);
    const looks: RunRow["looks"] = [];
    for (const look of LOOKS) {
      await playUntil(run, mode, (p) => p.packs >= player.packs + look);
      looks.push({
        villages: finishedVillages(run),
        hidden: hidden(run),
        levels: levels(run),
        rares: run.rares - player.rares,
      });
    }
    await playUntil(run, mode, (p) => p.marks["villages:6"] !== undefined || p.packs >= player.packs + HORIZON);
    const after: RunRow["after"] = {};
    for (const key of AFTER) {
      const mark = run.marks[key];
      after[key] = mark
        ? [Math.max(0, mark.packs - player.packs), Math.max(0, mark.day - dayOf(player))]
        : null;
    }
    runs.push({ after, looks, pairs: run.pairs.slice(player.pairs.length) });
  }
  return { start, runs };
}

// --- going back to finished villages ---

export const CEILINGS: { name: string; ceiling: Ceiling }[] = [
  { name: "no bonus", ceiling: null },
  { name: "400", ceiling: 400 },
  { name: "800", ceiling: 800 },
];

const RETURNING: Scenario[] = [
  { name: "Strong company, fixed favorites", options: {} },
  { name: "Strong company, no favorites", options: { favorites: "none" } },
  { name: "No powers, no gifts", options: NOTHING },
];
export const RETURNS: Scenario[] = RETURNING.flatMap(({ name, options }): Scenario[] => [
  { name: `${name}, goes back after the sixth village`, options: { ...options, returns: "after" } },
  { name: `${name}, stays in each village`, options: { ...options, returns: "stays" } },
]);

/** Packs after the sixth alliance until every mask is at its highest level, by ceiling. */
export async function runReturns({ options }: Scenario, id: string): Promise<(number | null)[]> {
  const player = newPlayer(id, { ...DEFAULTS, ...options });
  await playUntil(player, "current", (p) => p.marks.allies !== undefined);
  const packs: (number | null)[] = [];
  for (const { ceiling } of CEILINGS) {
    const run = copyPlayer(player);
    await playUntil(
      run,
      { promotion: "none", ceiling },
      (p) => p.marks.levels !== undefined || p.packs >= player.packs + HORIZON,
    );
    packs.push(run.marks.levels ? Math.max(0, run.marks.levels.packs - player.packs) : null);
  }
  return packs;
}

// --- one finished village, with fixed powers ---

const ga = ALLIES.find((pair) => pair.region === "Ga-Wahi")!;
const [RAU, KAUKAU] = [ga.turaga.ownMaskId!, ga.toa.ownMaskId!];
/** The most that counts, see FAVORITE_LIFT_LIMIT. */
const FULL_LIFT = 3.8;

export const PAIR_CASES = [
  { name: "+0%, no favorites", bonus: 0, lift: 0, full: false },
  { name: "+100%, no favorites", bonus: 1, lift: 0, full: false },
  { name: "+300%, no favorites", bonus: 3, lift: 0, full: false },
  { name: "+300%, both favorites", bonus: 3, lift: FULL_LIFT, full: false },
  { name: "+300%, both favorites already full", bonus: 3, lift: FULL_LIFT, full: true },
];
export const PAIR_PLACES: { name: string; ceiling: Ceiling }[] = [{ name: "whole island", ceiling: null }, ...CEILINGS.slice(1)];

/** Every ordinary color found, all at level one, apart from full favorites. */
function everything(full: boolean): UserMask[] {
  return maskDefs
    .filter((def) => def.base_rarity !== "MYTHIC")
    .map((def) => ({
      ...newUserMask("pair", def.mask_id),
      owned_count: 1,
      level: full && [RAU, KAUKAU].includes(def.mask_id) ? def.max_level : 1,
      unlocked_colors: getAvailableColors(def.base_rarity, def.generation, def.original_color),
    }));
}

/** Packs until Kaukau, Rau, every Rare and every Common are full. */
export async function runPair(caseIndex: number, placeIndex: number, id: string): Promise<number[]> {
  const { bonus, lift, full } = PAIR_CASES[caseIndex];
  const { ceiling } = PAIR_PLACES[placeIndex];
  const player = newPlayer(id, DEFAULTS, everything(full));
  // Every power at its limit goes with +300%. Nobody changes masks, so these stay.
  const isCapped = bonus === 3;
  player.powers = { ...noBuffs(), protodermis: bonus, rarity_odds: isCapped ? 1 : 0, color_variants: isCapped ? 1.5 : 0 };
  player.lift = lift;
  if (lift > 0) player.favorites = { common: RAU, rare: KAUKAU };
  const mode: Mode = placeIndex === 0 ? "current" : { promotion: "none", ceiling };
  player.region = placeIndex === 0 ? null : ga;
  if (!isFinished(ga, Array.from(player.masks.values()))) throw new Error("Ga-Wahi should be finished");

  const isFull = (ids: string[]) =>
    ids.every((mask) => player.masks.get(mask)!.level === maskDefs.find((m) => m.mask_id === mask)!.max_level);
  const ids = (rarity: string) => maskDefs.filter((m) => m.base_rarity === rarity).map((m) => m.mask_id);
  const goals = [[KAUKAU], [RAU], ids("RARE"), ids("COMMON")];
  const packs: number[] = goals.map((goal) => (isFull(goal) ? 0 : -1));
  while (packs.includes(-1)) {
    await openStoredPack(player, mode, `${id}:${player.packs}`);
    goals.forEach((goal, i) => {
      if (packs[i] === -1 && isFull(goal)) packs[i] = player.packs;
    });
  }
  return packs;
}

// --- the check of the simulator ---

const MIRU = "3";
export const LAST_FIND_RULES = ["current", "none", "scaled", "flat"] as const;

/** The proposal's last blue Miru, drawn with the real rules instead of calculated. */
export async function runLastFind(rules: "current" | Promotion, id: string): Promise<number> {
  const masks = everything(false).map((mask) =>
    mask.mask_id === MIRU
      ? { ...mask, unlocked_colors: mask.unlocked_colors.filter((color) => color !== "blue") }
      : mask,
  );
  const player = newPlayer(id, DEFAULTS, masks);
  player.region = ga;
  const mode: Mode = rules === "current" ? "current" : { promotion: rules, ceiling: 800 };
  while (!player.masks.get(MIRU)!.unlocked_colors.includes("blue")) {
    await openStoredPack(player, mode, `${id}:${player.packs}`);
  }
  return player.packs;
}

/** How often a slot in a new region is a Rare, to compare with the proposal's percentages. */
export function rareShare(promotion: Promotion, slots: number, seed: string): number {
  const masks = everything(false).map((mask) =>
    mask.mask_id === MIRU ? { ...mask, unlocked_colors: ["standard"] } : mask,
  );
  const rand = seededRandom(seed);
  let found = 0;
  for (let i = 0; i < slots; i += 1) {
    const [{ mask }] = pickExploring(["normal"], noBuffs(), masks, rand, ga, undefined, promotion);
    if (mask.base_rarity === "RARE") found += 1;
  }
  return found / slots;
}
