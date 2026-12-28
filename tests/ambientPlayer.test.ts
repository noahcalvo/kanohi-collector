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
  const loadIsland = vi.fn(() => Promise.resolve(() => island));
  const player = createMusicPlayer({ storage: () => storage, createContext, loadIsland });
  return { player, values, context, island, createContext, loadIsland };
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
});
