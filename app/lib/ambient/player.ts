import { createStoredSwitch } from "../storedSwitch";

/**
 * Whether music is on, and when it may actually sound: only after the player
 * has tapped something, and only while the app is in the foreground.
 */

export const MUSIC_KEY = "kc_music";
/** A little longer than the island's fade out. */
export const SUSPEND_AFTER_MS = 1500;

/**
 * Where the player is in the tutorial: its black slides are silent, and on the beach the
 * ocean comes in before the instruments do. Everywhere else, music just plays.
 */
export type Stage = "silence" | "shore" | "everywhere";

export interface Playable {
  play: (options: { gently: boolean }) => void;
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
  let create: ((context: Context) => Playable) | null = null;
  let island: Playable | null = null;
  let stage: Stage = "everywhere";
  // The ocean goes first once. After that the instruments are there to stay.
  let joined = false;
  let loading = false;
  let playing = false;
  let suspendTimer: ReturnType<typeof setTimeout> | undefined;

  const mayPlay = () => setting.isOn() && !hidden;

  /** Only built here, as its clock runs from then on and its waves would pile up. */
  function playIsland() {
    if (!create || !context || playing || !mayPlay() || stage === "silence") return;
    island ??= create(context);
    playing = true;
    island.play({ gently: stage === "shore" && !joined });
    joined = true;
  }

  /** The first call must come from a tap, or the browser keeps the audio silent. */
  function start() {
    // One that has played waits with its clock stopped. Otherwise a tap may unlock the audio.
    if (island && stage === "silence") return;
    clearTimeout(suspendTimer);
    context ??= createContext();
    // Also after a phone call or the like. Rejects if it isn't allowed yet.
    context.resume().catch(() => {});
    if (create) {
      playIsland();
      return;
    }
    if (loading) return;
    loading = true;
    loadIsland()
      .then((loaded) => {
        create = loaded;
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
    /** On from here for whoever never chose. The next tap starts it, as this isn't one. */
    onUnlessChosen() {
      if (!setting.isChosen()) setting.set(true);
    },
    /** Call on any tap or key press: starts music left on from an earlier visit. */
    wake() {
      if (mayPlay()) start();
    },
    setHidden(next: boolean) {
      hidden = next;
      if (!context || !setting.isOn()) return;
      if (hidden) stop();
      else start();
    },
    /** The tutorial says where the player is, and "everywhere" as they leave it. */
    setStage(next: Stage) {
      if (next === stage) return;
      const held = stage === "silence";
      stage = next;
      if (next === "silence") joined = false;
      if (!context || !mayPlay()) return;
      if (next === "silence") stop();
      else if (held) start();
    },
    /** Another tab changed the setting. */
    syncFromStorage() {
      if (!setting.syncFromStorage() || !context) return;
      if (mayPlay()) start();
      else stop();
    },
  };
}
