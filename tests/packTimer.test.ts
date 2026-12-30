import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addPowers, noBuffs } from "../lib/buffs";
import { PACK_UNITS_PER_PACK, PACK_UNIT_SECONDS } from "../lib/constants";
import { packCap, packsLost, settleTimer, unitsAfterSwap } from "../lib/packTimer";

const NOW = new Date("2026-12-28T12:00:00.000Z");
const longAgo = new Date("2026-01-01T00:00:00.000Z");
const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000);

describe("pack timer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("adds only whole packs of storage", () => {
    expect(packCap(noBuffs())).toBe(3);
    expect(packCap({ ...noBuffs(), pack_stacking: 0.5 })).toBe(3);
    expect(packCap({ ...noBuffs(), pack_stacking: 1.5 })).toBe(4);
    expect(packCap({ ...noBuffs(), pack_stacking: 10 })).toBe(13);
  });

  it("keeps packs over the limit, and banks no time for them", () => {
    const settled = settleTimer({ fractional_units: 40, last_unit_ts: longAgo }, noBuffs());
    expect(settled.fractional_units).toBe(40);
    expect(settled.last_unit_ts).toEqual(NOW);
  });

  it("fills up to the limit and stops there", () => {
    const settled = settleTimer({ fractional_units: 14, last_unit_ts: longAgo }, noBuffs());
    expect(settled.fractional_units).toBe(15);
    expect(settled.last_unit_ts).toEqual(NOW);
  });

  it("earns whole units and keeps the time left over", () => {
    const settled = settleTimer(
      { fractional_units: 2, last_unit_ts: ago(PACK_UNIT_SECONDS * 2 + 60) },
      noBuffs(),
    );
    expect(settled.fractional_units).toBe(4);
    expect(settled.last_unit_ts).toEqual(ago(60));
  });

  it("earns faster with the pack timer's power", () => {
    const settled = settleTimer(
      { fractional_units: 0, last_unit_ts: ago(PACK_UNIT_SECONDS * 2) },
      { ...noBuffs(), cd_reduction: 0.5 },
    );
    expect(settled.fractional_units).toBe(3);
  });

  it("caps stacked Kakama and Mahiki at one third of the normal pack time", () => {
    const powers = addPowers([
      ...Array(3).fill({ mask_id: "4", value: 0.5 }),
      ...Array(2).fill({ mask_id: "9", value: 0.4 }),
    ]);
    const seconds = PACK_UNIT_SECONDS * PACK_UNITS_PER_PACK / 3;
    const units = (elapsed: number) =>
      settleTimer({ fractional_units: 0, last_unit_ts: ago(elapsed) }, powers).fractional_units;
    expect(units(seconds - 1)).toBe(PACK_UNITS_PER_PACK - 1);
    expect(units(seconds)).toBe(PACK_UNITS_PER_PACK);
  });

  it("returns a copy with everything else in place", () => {
    const timer = { fractional_units: 14, last_unit_ts: longAgo, pity_counter: 7 };
    expect(settleTimer(timer, noBuffs()).pity_counter).toBe(7);
    expect(timer).toEqual({ fractional_units: 14, last_unit_ts: longAgo, pity_counter: 7 });
  });

  it("costs only the room a swap takes away", () => {
    expect(packsLost(8, 4, 4)).toBe(0);
    expect(packsLost(8, 4, 3)).toBe(1);
    expect(packsLost(4, 4, 3)).toBe(1);
    expect(packsLost(3, 4, 3)).toBe(0);
    expect(packsLost(8, 3, 5)).toBe(0);
    expect(unitsAfterSwap(40, 20, 15)).toBe(35);
    expect(unitsAfterSwap(17, 20, 15)).toBe(15);
    expect(unitsAfterSwap(12, 20, 15)).toBe(12);
    expect(unitsAfterSwap(40, 15, 25)).toBe(40);
  });
});

describe("pack timer with no waiting time", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("is always full, and still keeps extra packs", async () => {
    vi.stubEnv("PACK_UNIT_SECONDS", "0");
    vi.resetModules();
    const { settleTimer: settle } = await import("../lib/packTimer");
    const { noBuffs: none } = await import("../lib/buffs");
    expect(settle({ fractional_units: 2, last_unit_ts: longAgo }, none()).fractional_units).toBe(15);
    expect(settle({ fractional_units: 40, last_unit_ts: longAgo }, none()).fractional_units).toBe(40);
  });

  it("reports the packs that are stored", async () => {
    vi.stubEnv("PACK_UNIT_SECONDS", "0");
    vi.resetModules();
    const { packStatus } = await import("../lib/engine");
    const { noBuffs: none } = await import("../lib/buffs");
    const { createMemoryStore } = await import("../lib/store/memoryStore");
    const store = createMemoryStore({ seedUserId: "u", seedPackId: "free_daily_v1" });
    const progress = (await store.getUserPackProgress("u", "free_daily_v1"))!;
    await store.upsertUserPackProgress({ ...progress, fractional_units: 40 });
    const status = await packStatus(true, "u", "free_daily_v1", store, { buffs: none() });
    expect(status).toMatchObject({
      pack_ready: true,
      stored_packs: 8,
      fractional_units: 40,
      pack_cap: 3,
      earning_paused: true,
      time_to_next_pack: null,
    });
  });
});
