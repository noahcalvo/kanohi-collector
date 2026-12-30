import { describe, expect, it } from "vitest";
import { ageLine, favoritesLine, friendPackLine, joinedLine, sendLine } from "../lib/friends/words";

describe("a friend in words", () => {
  it("counts the days since they woke up on the beach", () => {
    expect(ageLine(0)).toBe("On the island since today");
    expect(ageLine(1)).toBe("On the island for 1 day");
    expect(ageLine(41)).toBe("On the island for 41 days");
  });

  it("names who the dots stand for", () => {
    expect(joinedLine(["tahu"])).toBe("Tahu has joined them");
    expect(joinedLine(["tahu", "gali", "vakama"])).toBe("Tahu, Gali and Vakama have joined them");
  });

  it("names their favorites", () => {
    expect(favoritesLine(["1", "3"])).toBe("Favorites: Hau, Miru");
  });
});

describe("whether a friend can be sent a pack, in words", () => {
  // By the player's own calendar, so these are local times.
  const now = new Date(2026, 11, 30, 9);
  const resting = (until: Date) =>
    sendLine({ kind: "resting", until: until.toISOString() }, "Lena", now);

  it("says when they can be sent another", () => {
    expect(resting(new Date(2026, 11, 30, 20))).toBe("You can send another later today.");
    expect(resting(new Date(2026, 11, 31, 1))).toBe("You can send another tomorrow.");
    expect(resting(new Date(2027, 0, 1, 8))).toBe("You can send another in 2 days.");
    expect(resting(new Date(2027, 0, 2, 9))).toBe("You can send another in 3 days.");
  });

  it("says what else is in the way", () => {
    expect(sendLine({ kind: "full" }, "Lena", now)).toBe("Lena can't get any more packs right now.");
    expect(sendLine({ kind: "account" }, "Lena", now)).toBe("Create an account to send packs.");
  });

  it("says nothing if nothing is, or before Naming day", () => {
    expect(sendLine({ kind: "ready" }, "Lena", now)).toBeNull();
    expect(sendLine({ kind: "hidden" }, "Lena", now)).toBeNull();
  });
});

describe("the crab with a friend's pack", () => {
  const first =
    "The crab has brought a parcel. The handwriting is yours. You don't remember writing it.";
  const later = [
    "There's sand on this pack. It isn't from your beach.",
    "The crab comes up out of the sea with a pack. You wait a while to see if anything else does.",
    "The crab has brought a pack from a long way off. It would like to sit down now.",
  ];

  it("has a line for the first one, and three in turn for the rest", () => {
    expect([0, 1, 2, 3, 4, 7].map(friendPackLine)).toEqual([first, ...later, later[0], later[0]]);
  });
});
