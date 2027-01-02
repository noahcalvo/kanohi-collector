import { colorName, maskName } from "../labels";
import type { CharacterId } from "../types";
import type { Region } from "./regions";
import type { RegionView } from "./view";

// What a player reads about exploring. Noah approved each line, so copy them word for word.

export const LOOK_WAITING_LINE =
  "There's a pack you've already looked into. Open it first, then you can travel.";
/** Only an outdated page can ask for this. */
export const CANT_EXPLORE_LINE =
  "Become an ally of all six villages first. Then you can explore the island.";

export const EXPLORE_ISLAND = "Explore Mata Nui";
export const MAP_TITLE = "Mata Nui";
export const WHOLE_ISLAND = { name: "The whole island", line: "Discover masks of all colors" };
export const EXPLORING_NOW = "Exploring now";
export const BACK_TO_ISLAND = "Back to the whole island";
/** While something is still missing in a region. */
export const SEARCH_LINE = "Masks you haven't found in these colors turn up more often here.";

/** In place of SEARCH_LINE once everything has been found in a region. */
export function pairLine({ pair }: Region): string {
  return `${pair.map(maskName).join(" and ")} give more protodermis when you find them again here.`;
}

/** After a look into a pack, of a mask they have but not in the region's color. */
export function missingLine(color: string): string {
  return `Missing in ${colorName(color)}`;
}

export function foundLine(color: string): string {
  return `Found in ${colorName(color)}`;
}

/** What someone leaves on the map for good, for screen readers. */
const LEFT_BEHIND: Partial<Record<CharacterId, string>> = {
  tahu: "Tahu's board lies ready beside the lava.",
  vakama: "Vakama's fire burns by the gate, without smoke.",
  gali: "Gali is holding a wave still in the bay.",
  nokama: "Nokama's wall stands by the houses.",
  lewa: "Lewa has hung a swing between the treehouses.",
  matau: "There's a lookout at the top of Matau's tree.",
  pohatu: "Pohatu's boulder has rolled to a stop.",
  onewa: "Onewa's carving stands by the gate.",
  kopaka: "Two sets of footprints cross the snow, side by side.",
  nuju: "A star shines over Nuju's tower.",
  onua: "Onua's tunnel is open. It's wide enough for two.",
  whenua: "Old things stand on Whenua's shelf.",
};
const LIT_LINE = "Every light in the village is on.";

/** What has changed in the picture of a region, for screen readers. Null if nothing has. */
export function changedLine({ residents, lit }: RegionView): string | null {
  const lines = residents.filter(({ complete }) => complete).map(({ character }) => LEFT_BEHIND[character]);
  return [...lines, lit && LIT_LINE].filter(Boolean).join(" ") || null;
}

/** What Color variants does while something is still missing in the region they explore. */
export const LOCAL_COLORS_MEANING = "Missing masks in this region's colors turn up more often.";

/** On your portrait, where you're exploring. */
export const EXPLORING = "Exploring";
export function exploringPlace(region: Region | null): string {
  return region?.allies.region ?? MAP_TITLE;
}

/** The same for screen readers, which can't see that it opens something. */
export function exploringLabel(region: Region | null): string {
  return `${EXPLORING} ${exploringPlace(region)}. Open the map of Mata Nui`;
}

export function exploreRegion({ allies }: Region): string {
  return `Explore ${allies.region}`;
}

export function discoverLine({ colors }: Region): string {
  return `Discover ${colorName(colors.COMMON)} Commons, and ${colorName(colors.RARE)} Rares. Gray masks can still be found.`;
}

/** Over the masks of a region, the Toa's first. */
export function foundHeading({ colors }: Region): string {
  return `Found in ${colorName(colors.RARE)} and ${colorName(colors.COMMON)}`;
}
