import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMusicPlayer, MUSIC_KEY, SUSPEND_AFTER_MS } from "../app/lib/ambient/player";

function setup({ stored = null as string | null, blockedStorage = false } = {}) {
  const values = new Map<string, string>(stored === null ? [] : [[MUSIC_KEY, stored]]);
  const storage = {
    getItem: (key: string) => {
      if (blockedStorage) throw new Error("blocked");
      return values.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (blockedStorage) throw new Error("blocked");
      values.set(key, value);
    },
  };
  const context = {
    resume: vi.fn(() => Promise.resolve()),
    suspend: vi.fn(() => Promise.resolve()),
  };
  const island = { play: vi.fn(), pause: vi.fn() };
  const createContext = vi.fn(() => context);
  const create = vi.fn(() => island);
  const loadIsland = vi.fn(() => Promise.resolve(create));
  const player = createMusicPlayer({ storage: () => storage, createContext, loadIsland });
  return { player, values, context, island, create, createContext, loadIsland };
}

/** Lets the pending promises finish. */
const settle = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("music player", () => {
  it("is off by default and loads nothing", async () => {
    const { player, createContext, loadIsland } = setup();
    player.wake();
    await settle();
    expect(player.isOn()).toBe(false);
    expect(createContext).not.toHaveBeenCalled();
    expect(loadIsland).not.toHaveBeenCalled();
  });

  it("can be on for whoever never chose, and waits for a tap even then", async () => {
    const { player, values, createContext } = setup();
    player.onUnlessChosen();
    expect(player.isOn()).toBe(true);
    expect(values.get(MUSIC_KEY)).toBe("on");
    expect(createContext).not.toHaveBeenCalled();
    player.wake();
    expect(createContext).toHaveBeenCalledTimes(1);
  });

  it("stays off for whoever turned it off, before or during this visit", () => {
    const before = setup({ stored: "off" }).player;
    before.onUnlessChosen();
    expect(before.isOn()).toBe(false);

    const { player } = setup({ blockedStorage: true });
    player.onUnlessChosen();
    player.setOn(false);
    player.onUnlessChosen();
    expect(player.isOn()).toBe(false);
  });

  it("creates the audio within the tap that turns it on", async () => {
    const { player, values, context, island, createContext } = setup();
    const listener = vi.fn();
    player.subscribe(listener);

    player.setOn(true);
    expect(createContext).toHaveBeenCalledTimes(1);
    expect(context.resume).toHaveBeenCalled();
    expect(player.isOn()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(values.get(MUSIC_KEY)).toBe("on");

    await settle();
    expect(island.play).toHaveBeenCalledTimes(1);
  });

  it("waits for the first tap when music was on last time", async () => {
    const { player, createContext, island } = setup({ stored: "on" });
    expect(player.isOn()).toBe(true);
    player.setHidden(true);
    player.setHidden(false);
    expect(createContext).not.toHaveBeenCalled();

    player.wake();
    await settle();
    expect(island.play).toHaveBeenCalledTimes(1);
  });

  it("doesn't start again on every tap", async () => {
    const { player, island, createContext } = setup({ stored: "on" });
    player.wake();
    player.wake();
    await settle();
    player.wake();
    await settle();
    expect(createContext).toHaveBeenCalledTimes(1);
    expect(island.play).toHaveBeenCalledTimes(1);
  });

  it("fades out, then suspends the audio", async () => {
    const { player, island, context, values } = setup();
    player.setOn(true);
    await settle();
    player.setOn(false);
    expect(values.get(MUSIC_KEY)).toBe("off");
    expect(island.pause).toHaveBeenCalledTimes(1);
    expect(context.suspend).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SUSPEND_AFTER_MS);
    expect(context.suspend).toHaveBeenCalledTimes(1);
  });

  it("stays silent if turned off while the sound is loading", async () => {
    const { player, island } = setup();
    player.setOn(true);
    player.setOn(false);
    await settle();
    expect(island.play).not.toHaveBeenCalled();
  });

  it("keeps playing if turned back on during the fade", async () => {
    const { player, island, context } = setup();
    player.setOn(true);
    await settle();
    player.setOn(false);
    vi.advanceTimersByTime(SUSPEND_AFTER_MS / 2);
    player.setOn(true);
    await settle();
    vi.advanceTimersByTime(SUSPEND_AFTER_MS * 2);
    expect(island.play).toHaveBeenCalledTimes(2);
    expect(context.suspend).not.toHaveBeenCalled();
  });

  it("pauses in the background and resumes on return", async () => {
    const { player, island, context } = setup();
    player.setOn(true);
    await settle();
    player.setHidden(true);
    vi.advanceTimersByTime(SUSPEND_AFTER_MS);
    expect(island.pause).toHaveBeenCalledTimes(1);
    expect(context.suspend).toHaveBeenCalledTimes(1);
    expect(player.isOn()).toBe(true);

    player.setHidden(false);
    await settle();
    expect(island.play).toHaveBeenCalledTimes(2);
  });

  it("works for the visit when storage is blocked", async () => {
    const { player, island } = setup({ blockedStorage: true });
    expect(player.isOn()).toBe(false);
    player.setOn(true);
    await settle();
    expect(player.isOn()).toBe(true);
    expect(island.play).toHaveBeenCalledTimes(1);
  });

  it("tries again on the next tap if the sound fails to load", async () => {
    const { player, island, loadIsland } = setup();
    loadIsland.mockRejectedValueOnce(new Error("offline"));
    player.setOn(true);
    await settle();
    expect(island.play).not.toHaveBeenCalled();
    player.wake();
    await settle();
    expect(island.play).toHaveBeenCalledTimes(1);
  });

  it("follows a change made in another tab", async () => {
    const { player, values, island } = setup();
    player.setOn(true);
    await settle();
    const listener = vi.fn();
    player.subscribe(listener);
    values.set(MUSIC_KEY, "off");
    player.syncFromStorage();
    expect(player.isOn()).toBe(false);
    expect(island.pause).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  describe("in the tutorial", () => {
    it("holds the island through the prologue, and brings it in gently at the beach", async () => {
      const { player, context, island, createContext } = setup({ stored: "on" });
      player.setStage("silence");
      player.wake();
      player.wake();
      await settle();
      // Taps still unlock the audio, as the beach itself comes without one.
      expect(createContext).toHaveBeenCalledTimes(1);
      expect(context.resume).toHaveBeenCalled();
      expect(island.play).not.toHaveBeenCalled();

      player.setStage("shore");
      await settle();
      expect(island.play.mock.calls).toEqual([[{ gently: true }]]);
    });

    it("builds the island only once it may be heard, so that its waves can't pile up", async () => {
      const { player, create } = setup({ stored: "on" });
      player.setStage("silence");
      player.wake();
      await settle();
      expect(create).not.toHaveBeenCalled();
      player.setStage("shore");
      await settle();
      player.wake();
      await settle();
      expect(create).toHaveBeenCalledTimes(1);
    });

    it("falls silent again on the way back, and may come in gently again", async () => {
      const { player, island, context } = setup({ stored: "on" });
      player.setStage("silence");
      player.wake();
      player.setStage("shore");
      await settle();
      player.setStage("silence");
      expect(island.pause).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(SUSPEND_AFTER_MS);
      expect(context.suspend).toHaveBeenCalledTimes(1);
      // The island's clock stands still while it's held.
      context.resume.mockClear();
      player.wake();
      expect(context.resume).not.toHaveBeenCalled();

      player.setStage("shore");
      expect(island.play.mock.calls).toEqual([[{ gently: true }], [{ gently: true }]]);
    });

    it("doesn't begin again when the player comes back to the app", async () => {
      const { player, island } = setup({ stored: "on" });
      player.setStage("silence");
      player.wake();
      player.setStage("shore");
      await settle();
      player.setHidden(true);
      player.setHidden(false);
      expect(island.play.mock.calls).toEqual([[{ gently: true }], [{ gently: false }]]);
    });

    it("goes on as it was after the beach, and as usual after leaving the prologue", async () => {
      const { player, island } = setup({ stored: "on" });
      player.setStage("shore");
      player.wake();
      await settle();
      player.setStage("everywhere");
      expect(island.play).toHaveBeenCalledTimes(1);
      expect(island.pause).not.toHaveBeenCalled();

      player.setStage("silence");
      player.setStage("everywhere");
      expect(island.play.mock.calls[1]).toEqual([{ gently: false }]);
    });

    it("stays off for whoever has music off", async () => {
      const { player, createContext } = setup();
      player.setStage("silence");
      player.wake();
      player.setStage("shore");
      player.wake();
      await settle();
      expect(createContext).not.toHaveBeenCalled();
    });
  });
});
