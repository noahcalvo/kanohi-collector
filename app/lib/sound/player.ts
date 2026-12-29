import { createStoredSwitch } from "../storedSwitch";
import type { Effects, SoundName, SoundOptions } from "./effects";

/**
 * Whether sound effects are on, and whether one may play right now: only after the player
 * has tapped something, and only while the app is in the foreground.
 */

export const SOUND_KEY = "kc_sound";
/** Longer than any sound. After this the audio rests, as it keeps a computer awake. */
export const IDLE_MS = 15_000;
/** A sound that had to wait longer than this for the audio is dropped. */
export const LATE_MS = 500;

type AudioState = Pick<AudioContext, "resume" | "suspend" | "state">;
type Playable = Pick<Effects, "play" | "tearTo" | "stopAll">;

interface Deps<Context> {
  storage: () => Pick<Storage, "getItem" | "setItem">;
  createContext: () => Context;
  loadEffects: () => Promise<(context: Context) => Playable>;
}

const nothing = () => {};

export function createSoundPlayer<Context extends AudioState>({
  storage,
  createContext,
  loadEffects,
}: Deps<Context>) {
  const setting = createStoredSwitch({ key: SOUND_KEY, byDefault: true, storage });
  let hidden = false;
  let create: ((context: Context) => Playable) | null = null;
  let loading = false;
  let context: Context | null = null;
  let effects: Playable | null = null;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  const mayPlay = () => setting.isOn() && !hidden;

  function rest() {
    clearTimeout(idleTimer);
    context?.suspend().catch(nothing);
  }

  function stayAwake() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(rest, IDLE_MS);
  }

  function silence() {
    effects?.stopAll();
    rest();
  }

  /** Fetches the sounds, so the first tap has them ready. */
  function prepare() {
    if (create || loading || !setting.isOn()) return;
    loading = true;
    loadEffects()
      .then((loaded) => {
        create = loaded;
        // The first tap came before the sounds did.
        if (context) effects = create(context);
      })
      // Most likely offline: the next tap tries again.
      .catch(nothing)
      .finally(() => {
        loading = false;
      });
  }

  function wake() {
    if (!mayPlay()) return;
    context ??= createContext();
    if (create) effects ??= create(context);
    else prepare();
    // Also after a phone call or the like. Rejects if it isn't allowed yet.
    if (context.state !== "running") context.resume().catch(nothing);
    stayAwake();
  }

  return {
    subscribe: setting.subscribe,
    isOn: setting.isOn,
    prepare,
    /** Call it on any tap or key press: browsers only let a page be heard after one. */
    wake,
    /** Call it from the tap itself. */
    setOn(next: boolean) {
      if (!setting.set(next)) return;
      if (next) wake();
      else silence();
    },
    setHidden(next: boolean) {
      hidden = next;
      if (hidden) silence();
    },
    /** Another tab changed the setting. */
    syncFromStorage() {
      if (setting.syncFromStorage() && !setting.isOn()) silence();
    },

    /** Plays a sound if it may be heard now. Returns what stops it. */
    play(name: SoundName, options?: SoundOptions): () => void {
      if (!mayPlay() || !context || !effects) return nothing;
      stayAwake();
      if (context.state === "running") return effects.play(name, options);

      // Scheduled on a clock that stands still, it would play whenever that goes on.
      const askedAt = Date.now();
      let stop: () => void = nothing;
      let stopped = false;
      context
        .resume()
        .then(() => {
          if (stopped || !effects || !mayPlay() || Date.now() - askedAt > LATE_MS) return;
          stop = effects.play(name, options);
        })
        .catch(nothing);
      return () => {
        stopped = true;
        stop();
      };
    },

    /** The pack is torn this far now, 0 to 1. Call it as the finger goes down, too. */
    tearTo(progress: number) {
      if (!mayPlay() || !context || !effects) return;
      stayAwake();
      if (context.state === "running") effects.tearTo(progress);
      // Awake by the time the finger has moved.
      else context.resume().catch(nothing);
    },
  };
}
