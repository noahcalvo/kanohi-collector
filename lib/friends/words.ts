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
  saveName: "Continue",
  enterCode: "Enter a friend's code",
  add: "Add",
  needsMask: "Find your first mask before you add a friend.",
  empty: "Somewhere there's another beach like yours. Someone woke up on that one too.",
  send: "Send a pack",
  sent: "The crab has it.",
  needsAccount: "Create an account to send packs.",
  remove: "Remove",
  notNow: "Not now",
};

/** Only on the Friends page, a friend's sheet and in Settings. See IDENTITY.md. */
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
