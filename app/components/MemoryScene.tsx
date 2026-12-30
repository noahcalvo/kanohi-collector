"use client";

import { useEffect } from "react";
import { entryText, entryTitle } from "../../lib/story/chronicleText";
import type { MemoryKey } from "../../lib/story/memories";
import { sound } from "../lib/sound/sound";
import { Reflection } from "./Reflection";
import { RememberedWords, WORDS_AT, continueAfterWords } from "./RememberedWords";
import { ScenePage } from "./ScenePage";

/** There was another beach, and it has one wave. It breaks before the words begin. */
const WAVE_MEMORY: MemoryKey = "memory:first-morning";
const WORDS_AFTER_WAVE_AT = 3400;

/** Something you remember, with you as you were then: in your old mask. */
export function MemoryScene({
  sceneKey,
  calm,
  ...page
}: {
  sceneKey: MemoryKey;
  /** The player prefers reduced motion. */
  calm: boolean;
  more: boolean;
  onDone: () => void;
  onSkip: () => void;
}) {
  const [text, title] = [entryText(sceneKey), entryTitle(sceneKey)];
  const startMs = sceneKey === WAVE_MEMORY ? WORDS_AFTER_WAVE_AT : WORDS_AT;
  useEffect(() => (sceneKey === WAVE_MEMORY ? sound.play("wave") : undefined), [sceneKey]);
  return (
    <ScenePage label={title} continueAt={continueAfterWords(text, startMs)} {...page}>
      {(play) => (
        <>
          <Reflection worn={null} />
          <RememberedWords text={text} title={title} startMs={startMs} calm={calm} {...play} />
        </>
      )}
    </ScenePage>
  );
}
