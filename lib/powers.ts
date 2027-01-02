import { TOTAL_FOR, companyPowers } from "./buffs";
import { TOTAL_PACK_COOLDOWN_SECONDS, toTheHundredth } from "./clientConstants";
import { isCompanion } from "./company/cast";
import type { CompanyView, Known } from "./company/choices";
import { powerGiven, powerShare } from "./company/rules";
import { COMPANION_POWER, POWER_LIMITS, TIME_RETURNS_HOURS } from "./constants";
import { LOCAL_COLORS_MEANING } from "./exploration/words";
import { FAVORITE_LIFT_LIMIT, favoriteLift, liftOf } from "./favorites";
import { FAVORITE_POWER } from "./favoriteWords";
import { buffLabel, maskName, shareLabel } from "./labels";
import { packCap } from "./packTimer";
import { portraitMask } from "./portraits";
import { masks as maskDefs } from "./staticData";
import type { BuffTotals, BuffType, CharacterId, CompanionId, OwnedMask, Worn } from "./types";

/** Every power a mask can give today, in the order they're shown. */
const POWERS = [
  "PACK_STACKING",
  "CD_REDUCTION",
  "RARITY_ODDS",
  "DISCOVERY",
  "COLOR_VARIANTS",
  "PROTODERMIS",
  "INSPECTION",
  "TIME",
] as const satisfies readonly BuffType[];
type Power = (typeof POWERS)[number];

/** Someone's part of a power. */
export interface PowerGiver {
  who: Known;
  /** Null for someone you haven't met, so that nothing gives them away. */
  worn: Worn | null;
  /** "Hau level 2 · Full power", a companion's "Pakari", or empty for someone you haven't met. */
  detail: string;
  /** What they'd give without a limit: "+2 packs". */
  part: string;
}

/** What everyone gives of one power together. */
export interface PowerRow {
  power: BuffType;
  name: string;
  total: string;
  meaning: string;
  /** How close the total is to its limit, from 0 to 1. */
  filled: number;
  atLimit: boolean;
  givers: PowerGiver[];
}

/** The powers of the whole company, and the names of those nobody gives. */
export function powerRows(all: CompanyView): { given: PowerRow[]; missing: string[] } {
  // Only a companion gives a hundredth, so even as "someone" it would say who has come.
  // One you haven't met isn't counted at all.
  const company = all.company.filter(
    ({ character }) => !(isCompanion(character) && all.unmet.includes(character)),
  );
  const view = { ...all, company };
  const totals = companyPowers(view.company, view.masks);
  const rows = POWERS.map((power) => rowOf(power, totals, view));
  return {
    given: rows.filter((row) => row.givers.length > 0),
    // Only Vahi gives time. Whoever hasn't found it isn't told that there's such a power.
    missing: rows
      .filter((row) => row.givers.length === 0 && row.power !== "TIME")
      .map((row) => row.name),
  };
}

/** The powers closest to their limits, at most two. */
export function bestPowers(view: CompanyView): PowerRow[] {
  return [...powerRows(view).given].sort((a, b) => b.filled - a.filled).slice(0, 2);
}

function rowOf(power: Power, totals: BuffTotals, view: CompanyView): PowerRow {
  // Discovery is told as favorite masks once the player can have them.
  const favorites = Boolean(view.hasFavorites) && power === "DISCOVERY";
  const limit = favorites ? FAVORITE_LIFT_LIMIT : POWER_LIMITS[power]!;
  const total = favorites
    ? Math.min(favoriteLift(view.company, view.masks), limit)
    : totals[TOTAL_FOR[power]!];
  const givers = wearersOfPower(power, view);
  const companion = givers.map((giver) => giver.character).find(isCompanion);
  return {
    power,
    name: buffLabel(power, view.hasFavorites),
    total: favorites ? wholePercent(total) : totalLine(power, total, companion),
    meaning: favorites ? FAVORITE_POWER.meaning : meaningOf(power, totals, view.lacking),
    filled: Math.min(total / limit, 1),
    // Adding up tenths can fall just short.
    atLimit: total >= limit - 1e-9,
    givers: giversOf(power, givers, view),
  };
}

/** Who wears a mask with this power, and the mask. */
function wearersOfPower(power: Power, { company, masks }: CompanyView) {
  return company.reduce<{ character: CharacterId; worn: Worn; mask: OwnedMask }[]>(
    (list, { character, worn }) => {
      const mask = worn && masks.find((m) => m.mask_id === worn.mask_id);
      const def = mask && maskDefs.find((m) => m.mask_id === mask.mask_id);
      return worn && mask && def?.buff_type === power ? [...list, { character, worn, mask }] : list;
    },
    [],
  );
}

function giversOf(
  power: Power,
  wearers: ReturnType<typeof wearersOfPower>,
  { masks, unmet, hasFavorites }: CompanyView,
): PowerGiver[] {
  const givers = wearers.reduce<PowerGiver[]>((list, { character, worn, mask }) => {
    const companion = isCompanion(character);
    const fraction = powerShare(character, mask.mask_id, masks);
    const part =
      hasFavorites && power === "DISCOVERY"
        ? wholePercent(liftOf(mask.mask_id, mask.level, fraction))
        : partLine(power, powerGiven(character, mask, masks), companion);
    if (unmet.includes(character)) {
      return [...list, { who: "someone", worn: null, detail: "", part }];
    }
    const name = maskName(mask.mask_id);
    const share = shareLabel(power, fraction);
    // A companion's part doesn't come from a level or a share.
    const detail = companion ? name : `${name} level ${mask.level} · ${share}`;
    return [...list, { who: character, worn: portraitMask({ character, worn }, masks), detail, part }];
  }, []);
  // Anyone you haven't met comes last, as their place in the order would say who it is.
  return [...givers.filter((g) => g.who !== "someone"), ...givers.filter((g) => g.who === "someone")];
}

function totalLine(power: Power, total: number, companion?: CompanionId): string {
  if (companion) return exactTotal(power, total, companion);
  switch (power) {
    case "PACK_STACKING":
      return total < 1 ? "Not a whole pack yet" : packs(Math.floor(total));
    case "CD_REDUCTION":
      return `${timeSaved(total)} sooner`;
    case "INSPECTION":
      return `Sees into ${percent(total)} of packs`;
    case "TIME":
      return `${partLine(power, total)} every ${TIME_RETURNS_HOURS} hours`;
    default:
      return `+${percent(total)}`;
  }
}

/** A total with a companion in it, to the hundredth, so that their part shows. */
function exactTotal(power: Power, total: number, companion: CompanionId): string {
  if (power !== "PACK_STACKING") return toTheHundredth(power, total);
  // Only the others' whole packs count. A companion's hundredth never completes one, so
  // rounding down drops it, and it goes back on top.
  const room = Math.floor(total) + COMPANION_POWER[companion];
  return toTheHundredth(power, Math.min(room, POWER_LIMITS.PACK_STACKING!));
}

/** Hours don't add up from person to person, so a part of the pack timer is a speed. */
function partLine(power: Power, value: number, companion = false): string {
  if (companion) return toTheHundredth(power, value);
  switch (power) {
    case "PACK_STACKING":
      return packs(value);
    case "TIME":
      return `${value} pack${value === 1 ? "" : "s"}`;
    case "CD_REDUCTION":
      return `+${percent(value)} speed`;
    case "INSPECTION":
      return percent(value);
    default:
      return `+${percent(value)}`;
  }
}

function meaningOf(power: Power, totals: BuffTotals, lacking = false): string {
  switch (power) {
    case "PACK_STACKING":
      return `You can store ${packCap(totals)} packs.`;
    case "CD_REDUCTION":
      return "How much earlier each pack is ready.";
    case "RARITY_ODDS":
      return "Rares and Mythics turn up more often.";
    case "DISCOVERY":
      return "How often a mask you have gets another chance to be a new one.";
    case "COLOR_VARIANTS":
      return lacking ? LOCAL_COLORS_MEANING : "New colors turn up more often.";
    case "PROTODERMIS":
      return "More from every mask you find again.";
    case "INSPECTION":
      return "Shows the masks before you open the pack.";
    case "TIME":
      return "Call time forward on Home to open one right away.";
  }
}

const percent = (value: number) => `${Number((value * 100).toFixed(1))}%`;

/** "+67%". A Kaukau's thirds don't come out even. */
const wholePercent = (value: number) => `+${Math.round(value * 100)}%`;

const QUARTERS = ["", "¼", "½", "¾"];

/** "+2 packs" or "+1¼ packs". A mask gives packs in quarters. */
function packs(count: number): string {
  const whole = Math.floor(count);
  const quarters = QUARTERS[Math.round((count - whole) * 4)];
  return `+${whole || ""}${quarters} pack${count > 1 ? "s" : ""}`;
}

function timeSaved(bonus: number): string {
  // The engine divides pack time by (1 + bonus).
  const seconds = TOTAL_PACK_COOLDOWN_SECONDS - TOTAL_PACK_COOLDOWN_SECONDS / (1 + bonus);
  const minutes = Math.max(Math.round(seconds / 60), 1);
  const hours = Math.floor(minutes / 60);
  return [hours && `${hours}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(" ");
}
