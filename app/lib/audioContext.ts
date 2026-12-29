/** Call it from a tap, or the browser keeps it silent. */
export function createAudioContext(): AudioContext {
  // iOS: mix with the player's own music, and respect the silent switch.
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) audioSession.type = "ambient";
  return new AudioContext();
}

export function canPlayAudio(): boolean {
  return typeof AudioContext !== "undefined";
}
