import { createAudioContext } from "../audioContext";
import { createMusicPlayer } from "./player";

/** The one player of this page. Nothing here touches the browser until it is used. */
export const music = createMusicPlayer<AudioContext>({
  storage: () => window.localStorage,
  createContext: createAudioContext,
  loadIsland: () => import("./island").then((module) => module.createIsland),
});
