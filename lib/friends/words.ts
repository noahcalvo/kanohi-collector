import { listNames, maskName } from "../labels";
import type { CharacterId, SendState } from "../types";

// Approved by Noah on 2026-12-30, word for word. See Words in
// docs/superpowers/specs/2026-12-30-friends-design.md and the appendix of its plan.

export const FRIENDS = {
  title: "Friends",
  yourCode: "Your code",
  share: "Share",
  copied: "Link copied",
  changeCode: "Change code",
  changeCodeAsk: "Your old code will stop working.",
  yourName: "Your name",
  editName: "Edit",
  nameAsk: "What should friends call you?",
  nameHint: "Any name you like. Only friends and people with your code see it.",
  saveName: "Write it down",
  enterCode: "Enter a friend's code",
  add: "Add",
  badCode: "This code doesn't work.",
  needsMask: "Find your first mask before you add a friend.",
  empty: "Somewhere there's another beach like yours. Someone woke up on that one too.",
  send: "Send a pack",
  sent: "The crab has it.",
  needsAccount: "Create an account to send packs.",
  remove: "Remove",
  notNow: "Not now",
  /** Before the name, under one of the lines below. */
  sentBy: "Sent by",
};

const FIRST_PACK_LINE =
  "The crab has brought a parcel. The handwriting is yours. You don't remember writing it.";
const PACK_LINES = [
  "There's sand on this pack. It isn't from your beach.",
  "The crab comes up out of the sea with a pack. You wait a while to see if anything else does.",
  "The crab has brought a pack from a long way off. It would like to sit down now.",
];

/** What the crab does with a friend's pack, by how many of those the player has opened. */
export function friendPackLine(opened: number): string {
  return opened === 0 ? FIRST_PACK_LINE : PACK_LINES[(opened - 1) % PACK_LINES.length];
}

/** Only on the Friends page, a friend's sheet and in Settings. See docs/features/friends.md. */
export function levelLine(level: number): string {
  return `Level ${level}`;
}

export function ageLine(days: number): string {
  if (days === 0) return "On the island since today";
  return `On the island for ${days} ${days === 1 ? "day" : "days"}`;
}

/** The dots, in words. */
export function joinedLine(joined: CharacterId[]): string {
  return `${listNames(joined)} ${joined.length === 1 ? "has" : "have"} joined them`;
}

export function favoritesLine(maskIds: string[]): string {
  return `Favorites: ${maskIds.map(maskName).join(", ")}`;
}

export function addAsk(name: string): string {
  return `Add ${name}?`;
}

export function removeAsk(name: string): string {
  return `Remove ${name}? You'll leave each other's lists.`;
}

/** Why a friend can't be sent a pack, or null if they can, or if nothing should hint at it. */
export function sendLine(send: SendState, name: string, now: Date): string | null {
  switch (send.kind) {
    case "account":
      return FRIENDS.needsAccount;
    case "full":
      return `${name} can't get any more packs right now.`;
    case "resting":
      return `You can send another ${whenLine(new Date(send.until), now)}.`;
    default:
      return null;
  }
}

/** By the player's own calendar. */
function whenLine(until: Date, now: Date): string {
  const midnight = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  // Rounded, as a day is an hour longer or shorter when the clocks change.
  const days = Math.round((midnight(until) - midnight(now)) / 86_400_000);
  if (days <= 0) return "later today";
  return days === 1 ? "tomorrow" : `in ${days} days`;
}
