"use client";

import { useEffect } from "react";
import { entryText, entryTitle } from "../../lib/story/chronicleText";
import type { MemoryKey } from "../../lib/story/memories";
import { sound } from "../lib/sound/sound";
import { Passage } from "./Passage";
import { Reflection } from "./Reflection";
import { ScenePage, type ScenePlay } from "./ScenePage";

const TEXT_AT = 1400;
const CONTINUE_AT = 2800;

/** Something you remember, with you as you were then: in your old mask. */
export function MemoryScene({
  sceneKey,
  ...page
}: {
  sceneKey: MemoryKey;
  more: boolean;
  onDone: () => void;
  onSkip: () => void;
}) {
  return (
    <ScenePage label={entryTitle(sceneKey)} continueAt={CONTINUE_AT} {...page}>
      {(play) => <Memory sceneKey={sceneKey} {...play} />}
    </ScenePage>
  );
}

function Memory({ sceneKey, fadeAt }: ScenePlay & { sceneKey: MemoryKey }) {
  // There was another beach, and it has one wave. The other memories are silent.
  useEffect(
    () => (sceneKey === "memory:first-morning" ? sound.play("wave") : undefined),
    [sceneKey],
  );
  const text = fadeAt(TEXT_AT);
  return (
    <>
      <Reflection worn={null} />
      <div className={`mt-5 ${text.className}`} style={text.style}>
        <Passage text={entryText(sceneKey)} className="max-w-[36ch] text-left text-[17px]" />
        <p className="mt-3 text-sm text-slate-500">{entryTitle(sceneKey)}</p>
      </div>
    </>
  );
}
