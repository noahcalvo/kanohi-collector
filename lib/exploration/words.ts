import { colorName } from "../labels";
import type { Region } from "./regions";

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

/** What Color variants does while something is still missing in the region they explore. */
export const LOCAL_COLORS_MEANING = "Missing masks in this region's colors turn up more often.";

/** Beside the pack, where the next one comes from. */
export function exploringLine({ allies }: Region): string {
  return `Exploring ${allies.region}`;
}

/** The same for screen readers, which can't see that it opens something. */
export function exploringLabel(region: Region): string {
  return `${exploringLine(region)}. Open the map of Mata Nui`;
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
