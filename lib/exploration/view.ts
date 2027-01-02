import type { CompanyView } from "../company/choices";
import { wearable } from "../company/rules";
import { portraitMask } from "../portraits";
import { masks as maskDefs } from "../staticData";
import type { CharacterId, MePayload, OwnedMask, Scene, Worn } from "../types";
import { regionOf, type LocalRarity, type Region, type RegionKey } from "./regions";
import { isFinished, missingIn } from "./rules";

export interface Resident {
  character: CharacterId;
  worn: Worn | null;
  /** The masks found in their color, in mask order. */
  found: Worn[];
  /** Every mask they can wear has been found. */
  complete: boolean;
}

/** What the map shows of a region. */
export interface RegionView {
  region: Region;
  /** The Toa, then the Turaga. */
  residents: [Resident, Resident];
  /** Both are complete. */
  lit: boolean;
}

export function regionView(region: Region, view: CompanyView): RegionView {
  const resident = (character: CharacterId, rarity: LocalRarity): Resident => {
    const member = view.company.find((m) => m.character === character);
    const found = wearable(character, view.masks);
    return {
      character,
      worn: member ? portraitMask(member, view.masks) : null,
      found,
      complete: found.length === maskDefs.filter((def) => def.base_rarity === rarity).length,
    };
  };
  const { toa, turaga } = region.allies;
  const residents: RegionView["residents"] = [resident(toa.id, "RARE"), resident(turaga.id, "COMMON")];
  return { region, residents, lit: residents.every(({ complete }) => complete) };
}

/** Not before the last alliance scene is over. An older server leaves `exploration` out. */
export function showsIsland(exploration: MePayload["exploration"] | undefined, waiting: Scene[]): boolean {
  return Boolean(exploration) && !waiting.some(({ kind }) => kind === "ally");
}

/** Whether anything is still to be found in the region they explore. Nothing is on the whole island. */
export function lacksSomething(key: RegionKey | null, masks: OwnedMask[]): boolean {
  const region = regionOf(key);
  return region !== null && !isFinished(missingIn(region, masks));
}

/**
 * Whether a mask they have is still missing in the color of the region they explore. It asks
 * only what they've found, so it says nothing about what a pack they look into will bring.
 */
export function lacksColor(key: RegionKey | null, maskId: string, masks: OwnedMask[]): boolean {
  const region = regionOf(key);
  if (!region || !masks.some((mask) => mask.mask_id === maskId && mask.owned_count > 0)) return false;
  const { COMMON, RARE } = missingIn(region, masks);
  return COMMON.includes(maskId) || RARE.includes(maskId);
}
