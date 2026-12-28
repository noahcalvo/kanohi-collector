import { createMusicPlayer } from "./player";

/** The one player of this page. Nothing here touches the browser until it is used. */
export const music = createMusicPlayer<AudioContext>({
  storage: () => window.localStorage,
  createContext: () => {
    // iOS: mix with the player's own music, and respect the silent switch.
    const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
    if (audioSession) audioSession.type = "ambient";
    return new AudioContext();
  },
  loadIsland: () => import("./island").then((module) => module.createIsland),
});

export function canPlayMusic(): boolean {
  return typeof AudioContext !== "undefined";
}
