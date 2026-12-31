import { companionOf, HOME_VILLAGES } from "../company/cast";
import { unmet } from "../company/choices";
import { eyeColorOf } from "../company/eyeColors";
import { LITTLE_SHOP, favoriteIds, type Favorites } from "../favorites";
import { pendingScenes } from "../story/scenes";
import type { Story } from "../story/sync";
import type { CompanyMember, FriendCard, FriendWorn, SendState, UserMask, Worn } from "../types";
import { daysOnIsland, totalLevel } from "./rules";

const VAHI = "13";

/**
 * What one player may see of another. Whatever the viewer hasn't found is left out here, so
 * their browser never has it. The friend is only read, as they were last saved.
 */
export function friendCard(
  friend: {
    id: string;
    name: string;
    since: Date;
    eyeColor: string;
    masks: UserMask[];
    company: CompanyMember[];
    favorites: Favorites;
  },
  viewer: Story,
  send: SendState,
  now: Date,
): FriendCard {
  const strangers = unmet(pendingScenes(viewer.entries));
  const met = viewer.company
    .map(({ character }) => character)
    .filter((id) => id !== "you" && !strangers.includes(id));
  const found = friend.masks.filter(
    ({ mask_id, owned_count }) =>
      owned_count > 0 && (mask_id !== VAHI || ownedBy(viewer, VAHI) !== undefined),
  );
  const seenShop = viewer.entries.some(({ key, seen_at }) => key === LITTLE_SHOP && seen_at);

  return {
    id: friend.id,
    name: friend.name,
    eye_color: eyeColorOf(friend.eyeColor),
    level: totalLevel(friend.masks),
    days: daysOnIsland(friend.since, now),
    worn: wornBy(friend.company, viewer),
    joined: HOME_VILLAGES.flatMap(({ residents }) => residents.map(({ id }) => id))
      .filter((id) => met.includes(id) && friend.company.some((m) => m.character === id)),
    masks_found: found.length,
    favorites: seenShop ? favoriteIds(friend.favorites) : [],
    send,
  };
}

function wornBy(company: CompanyMember[], viewer: Story): FriendWorn {
  const worn = company.find(({ character }) => character === "you")?.worn;
  if (!worn) return { kind: "old" };
  const own = ownedBy(viewer, worn.mask_id);
  if (!own) return { kind: "hidden" };
  return { kind: "mask", mask_id: worn.mask_id, color: colorFor(worn, own) };
}

/** A companion's color is a secret until it's found, and gray until then. */
function colorFor({ mask_id, color }: Worn, own: UserMask): string {
  const isSecret = companionOf(mask_id, color) !== null && !own.unlocked_colors.includes(color);
  return isSecret ? "standard" : color;
}

function ownedBy({ masks }: Story, id: string): UserMask | undefined {
  return masks.find(({ mask_id, owned_count }) => mask_id === id && owned_count > 0);
}
