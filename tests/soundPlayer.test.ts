import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSoundPlayer, IDLE_MS, LATE_MS, SOUND_KEY } from "../app/lib/sound/player";

function setup({ stored = null as string | null } = {}) {
  const values = new Map<string, string>(stored === null ? [] : [[SOUND_KEY, stored]]);
  const storage = () => ({
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  });
  const context = {
    state: "suspended" as AudioContextState,
    /** How long the audio takes to wake up. */
    wakesIn: 0,
    resume: vi.fn(
      () =>
        new Promise<void>((resolve) => {
          setTimeout(() => {
            context.state = "running";
            resolve();
          }, context.wakesIn);
        }),
    ),
    suspend: vi.fn(() => {
      context.state = "suspended";
      return Promise.resolve();
    }),
  };
  const stop = vi.fn();
  const effects = { play: vi.fn(() => stop), tearTo: vi.fn(), stopAll: vi.fn() };
  const createContext = vi.fn(() => context);
  const loadEffects = vi.fn(() => Promise.resolve(() => effects));
  const player = createSoundPlayer({ storage, createContext, loadEffects });
  return { player, values, context, effects, stop, createContext, loadEffects };
}

const settle = () => vi.advanceTimersByTimeAsync(0);

/** A page the player has already tapped on. */
async function awake(options?: Parameters<typeof setup>[0]) {
  const all = setup(options);
  all.player.prepare();
  await settle();
  all.player.wake();
  await settle();
  return all;
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("sound player", () => {
  it("is on by default, but creates no audio before the first tap", async () => {
    const { player, createContext, effects } = setup();
    player.prepare();
    await settle();
    expect(player.isOn()).toBe(true);
    expect(() => player.play("snap")()).not.toThrow();
    player.tearTo(0.5);
    expect(createContext).not.toHaveBeenCalled();
    expect(effects.play).not.toHaveBeenCalled();
    expect(effects.tearTo).not.toHaveBeenCalled();
  });

  it("plays after a tap, and passes on how", async () => {
    const { player, effects, stop, createContext } = await awake();
    const stopSnap = player.play("snap", { delay: 0.2 });
    expect(effects.play).toHaveBeenCalledWith("snap", { delay: 0.2 });
    stopSnap();
    expect(stop).toHaveBeenCalledTimes(1);
    player.tearTo(0.5);
    expect(effects.tearTo).toHaveBeenCalledWith(0.5);
    player.wake();
    expect(createContext).toHaveBeenCalledTimes(1);
  });

  it("works when the first tap comes before the sounds have loaded", async () => {
    const { player, effects } = setup();
    player.wake();
    player.play("snap");
    expect(effects.play).not.toHaveBeenCalled();
    await settle();
    player.play("snap");
    expect(effects.play).toHaveBeenCalledTimes(1);
  });

  it("tries to load again on the next tap", async () => {
    const { player, effects, loadEffects } = setup();
    loadEffects.mockRejectedValueOnce(new Error("offline"));
    player.wake();
    await settle();
    player.play("snap");
    expect(effects.play).not.toHaveBeenCalled();
    player.wake();
    await settle();
    player.play("snap");
    expect(effects.play).toHaveBeenCalledTimes(1);
  });
});

describe("turned off", () => {
  it("loads and creates nothing", async () => {
    const { player, createContext, loadEffects } = await awake({ stored: "off" });
    player.play("snap");
    expect(createContext).not.toHaveBeenCalled();
    expect(loadEffects).not.toHaveBeenCalled();
  });

  it("stops what is playing, and plays again once it's back on", async () => {
    const { player, values, effects, context } = await awake();
    player.setOn(false);
    expect(values.get(SOUND_KEY)).toBe("off");
    expect(effects.stopAll).toHaveBeenCalledTimes(1);
    expect(context.state).toBe("suspended");
    player.play("snap");
    player.tearTo(0.5);
    expect(effects.play).not.toHaveBeenCalled();
    expect(effects.tearTo).not.toHaveBeenCalled();

    player.setOn(true);
    await settle();
    player.play("snap");
    expect(effects.play).toHaveBeenCalledTimes(1);
  });

  it("follows another tab", async () => {
    const { player, values, effects } = await awake();
    values.set(SOUND_KEY, "off");
    player.syncFromStorage();
    expect(effects.stopAll).toHaveBeenCalledTimes(1);
    player.play("snap");
    expect(effects.play).not.toHaveBeenCalled();
  });
});

describe("in the background", () => {
  it("is silent, and leaves nothing over for the return", async () => {
    const { player, effects, context } = await awake();
    player.setHidden(true);
    expect(effects.stopAll).toHaveBeenCalledTimes(1);
    expect(context.state).toBe("suspended");
    player.play("mythic");
    player.wake();
    await settle();
    expect(context.state).toBe("suspended");

    player.setHidden(false);
    await settle();
    expect(effects.play).not.toHaveBeenCalled();
    player.play("snap");
    await settle();
    expect(effects.play).toHaveBeenCalledTimes(1);
    expect(effects.play).toHaveBeenCalledWith("snap", undefined);
  });
});

describe("resting audio", () => {
  it("rests after a while without a sound or a tap", async () => {
    const { player, context } = await awake();
    await vi.advanceTimersByTimeAsync(IDLE_MS - 1000);
    player.play("mythic");
    await vi.advanceTimersByTimeAsync(IDLE_MS - 1000);
    expect(context.state).toBe("running");
    await vi.advanceTimersByTimeAsync(1000);
    expect(context.state).toBe("suspended");
  });

  async function resting(wakesIn: number) {
    const all = await awake();
    await vi.advanceTimersByTimeAsync(IDLE_MS);
    all.context.wakesIn = wakesIn;
    return all;
  }

  it("wakes up for a sound", async () => {
    const { player, effects, stop } = await resting(50);
    const stopChime = player.play("packReady");
    expect(effects.play).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(50);
    expect(effects.play).toHaveBeenCalledWith("packReady", undefined);
    stopChime();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("drops a sound that was stopped, turned off or late before it woke up", async () => {
    const stopped = await resting(50);
    stopped.player.play("mist")();
    await vi.advanceTimersByTimeAsync(50);
    expect(stopped.effects.play).not.toHaveBeenCalled();

    const off = await resting(50);
    off.player.play("mist");
    off.player.setOn(false);
    await vi.advanceTimersByTimeAsync(50);
    expect(off.effects.play).not.toHaveBeenCalled();

    const late = await resting(LATE_MS + 1);
    late.player.play("snap");
    await vi.advanceTimersByTimeAsync(LATE_MS + 1);
    expect(late.effects.play).not.toHaveBeenCalled();
  });

  it("wakes up as a finger takes hold of the pack, in time for the tear", async () => {
    const { player, effects, context } = await resting(20);
    player.tearTo(0);
    expect(context.resume).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(20);
    player.tearTo(0.1);
    expect(effects.tearTo.mock.calls).toEqual([[0.1]]);
  });
});
