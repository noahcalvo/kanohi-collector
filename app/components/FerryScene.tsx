"use client";

import { useEffect, useState } from "react";
import { entryText, entryTitle } from "../../lib/story/chronicleText";
import { CROSSING } from "../../lib/story/ferry";
import type { CompanyMember } from "../../lib/types";
import { useMoments } from "../hooks/useMoments";
import { sound } from "../lib/sound/sound";
import { JustAppointed } from "./Appointed";
import { Bay } from "./Bay";
import { CharacterHead } from "./CharacterHead";
import { Passage } from "./Passage";
import { ScenePage, type ScenePlay } from "./ScenePage";

const TEXT_AT = 1400;
const CONTINUE_AT = 2800;
/** Once there's been time to read about the morning. */
const APPOINTED_AT = 4600;
const APPOINTED_MOMENT = [APPOINTED_AT];
const CONTINUE_AFTER_TITLE = 6800;

/** Nokama's request, or the morning you turn up to draw. */
export function FerryScene({
  sceneKey,
  company,
  appoints,
  ...page
}: {
  sceneKey: string;
  company: CompanyMember[];
  /** The crossing makes you the Chronicler. It doesn't for someone who was already. */
  appoints: boolean;
  more: boolean;
  onDone: () => void;
  onSkip: () => void;
}) {
  const titled = sceneKey === CROSSING && appoints;
  return (
    <ScenePage
      label={entryTitle(sceneKey)}
      continueAt={titled ? CONTINUE_AFTER_TITLE : CONTINUE_AT}
      {...page}
    >
      {(play) => <Morning sceneKey={sceneKey} company={company} titled={titled} {...play} />}
    </ScenePage>
  );
}

function Morning({
  sceneKey,
  company,
  titled,
  fast,
  fadeAt,
}: ScenePlay & { sceneKey: string; company: CompanyMember[]; titled: boolean }) {
  // One wave on the landing, which goes when you do.
  useEffect(() => sound.play("wave"), []);
  const [appointed, setAppointed] = useState(false);
  useMoments(titled ? APPOINTED_MOMENT : null, fast, () => setAppointed(true));

  const atLanding = sceneKey === CROSSING;
  // She's away in the morning.
  const id = atLanding ? "you" : "nokama";
  const worn = company.find((member) => member.character === id)?.worn ?? null;
  const picture = fadeAt(0);
  const text = fadeAt(TEXT_AT);
  return (
    <>
      <div className={`w-full max-w-md ${picture.className}`} style={picture.style}>
        <Bay tied={atLanding} />
        <div className="relative mx-auto -mt-6 w-32">
          <CharacterHead character={id} worn={worn} size="fill" />
        </div>
      </div>
      <div className={`mt-5 ${text.className}`} style={text.style}>
        <Passage text={entryText(sceneKey)} className="max-w-[36ch] text-left text-[17px]" />
        {titled && <JustAppointed held={!appointed} />}
      </div>
    </>
  );
}
