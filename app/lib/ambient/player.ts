import { createStoredSwitch } from "../storedSwitch";

/**
 * Whether music is on, and when it may actually sound: only after the player
 * has tapped something, and only while the app is in the foreground.
 */

export const MUSIC_KEY = "kc_music";
/** A little longer than the island's fade out. */
export const SUSPEND_AFTER_MS = 1500;

export interface Playable {
  play: () => void;
  pause: () => void;
}

interface Deps<Context> {
  storage: () => Pick<Storage, "getItem" | "setItem">;
  createContext: () => Context;
  loadIsland: () => Promise<(context: Context) => Playable>;
}

export function createMusicPlayer<Context extends Pick<AudioContext, "resume" | "suspend">>({
  storage,
  createContext,
  loadIsland,
}: Deps<Context>) {
  const setting = createStoredSwitch({ key: MUSIC_KEY, byDefault: false, storage });
  let hidden = false;
  let context: Context | null = null;
  let island: Playable | null = null;
  let loading = false;
  let playing = false;
  let suspendTimer: ReturnType<typeof setTimeout> | undefined;

  const shouldPlay = () => setting.isOn() && !hidden;

  function playIsland() {
    if (!island || playing || !shouldPlay()) return;
    playing = true;
    island.play();
  }

  /** The first call must come from a tap, or the browser keeps the audio silent. */
  function start() {
    clearTimeout(suspendTimer);
    context ??= createContext();
    // Also after a phone call or the like. Rejects if it isn't allowed yet.
    context.resume().catch(() => {});
    if (island) {
      playIsland();
      return;
    }
    if (loading) return;
    loading = true;
    const audio = context;
    loadIsland()
      .then((create) => {
        island = create(audio);
        playIsland();
      })
      // Most likely offline: the next tap tries again.
      .catch(() => {})
      .finally(() => {
        loading = false;
      });
  }

  function stop() {
    if (playing) island?.pause();
    playing = false;
    clearTimeout(suspendTimer);
    suspendTimer = setTimeout(() => {
      context?.suspend().catch(() => {});
    }, SUSPEND_AFTER_MS);
  }

  return {
    subscribe: setting.subscribe,
    isOn: setting.isOn,
    /** Call it from the tap itself. */
    setOn(next: boolean) {
      if (!setting.set(next)) return;
      if (next) start();
      else stop();
    },
    /** Call on any tap or key press: starts music left on from an earlier visit. */
    wake() {
      if (shouldPlay()) start();
    },
    setHidden(next: boolean) {
      hidden = next;
      if (!context || !setting.isOn()) return;
      if (hidden) stop();
      else start();
    },
    /** Another tab changed the setting. */
    syncFromStorage() {
      if (!setting.syncFromStorage() || !context) return;
      if (shouldPlay()) start();
      else stop();
    },
  };
}
