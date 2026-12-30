import { describe, expect, it } from "vitest";
import { latestMe } from "../app/lib/latestMe";
import type { MePayload } from "../lib/types";

const me = {
  company: [{ character: "you", worn: null }],
  chronicle: [{ key: "joined:tahu", reached_at: null }],
  gifts: { waiting: [{ key: "level:7:5", kind: "pack" }], opened: 2 },
} as unknown as MePayload;

describe("the player's data, fetched again", () => {
  it("is what the server says now", () => {
    const now = { ...me, chronicle: [], gifts: { waiting: [], opened: 3 } };
    expect(latestMe(me, now)).toEqual(now);
    expect(latestMe(null, now)).toEqual(now);
  });

  // The site was rolled back while this page was open. It must not crash.
  it("keeps what an older server doesn't know about", () => {
    const { company } = me;
    expect(latestMe(me, { company } as MePayload)).toEqual(me);
  });

  it("leaves out someone a newer server knows about", () => {
    const company = [
      { character: "someone-new", worn: null },
      { character: "you", worn: null },
    ];
    expect(latestMe(me, { ...me, company } as unknown as MePayload).company).toEqual(me.company);
  });
});
