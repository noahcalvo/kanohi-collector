import { createAudioContext } from "../audioContext";
import { createSoundPlayer } from "./player";

/** Plays the sound effects of this page. Nothing here touches the browser until it is used. */
export const sound = createSoundPlayer<AudioContext>({
  storage: () => window.localStorage,
  createContext: createAudioContext,
  loadEffects: () => import("./effects").then((module) => module.createEffects),
});
