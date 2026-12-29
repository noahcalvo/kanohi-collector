"use client";

import { alliesPixels } from "../../lib/revealEffects";
import type { Allies } from "../../lib/story/milestones";
import { useMoments } from "../hooks/useMoments";
import { sound } from "../lib/sound/sound";
import { RegionSign } from "./RegionSign";
import { Burst } from "./RevealEffects";
import { ScenePage, type ScenePlay } from "./ScenePage";

/** The place shows first, as at the end of the walk from the beach. Then what you are to it. */
const TITLE_AT = 1300;
const CONTINUE_AT = 2900;
const TITLE_MOMENT = [TITLE_AT];
const TITLE_MOMENT_CALM = [300];
const PIXELS = 44;

/** You've met both the Toa and the Turaga of a region, and it takes you for one of its own. */
export function AllyScene({
  allies,
  ...page
}: {
  allies: Allies;
  calm: boolean;
  more: boolean;
  onDone: () => void;
  onSkip: () => void;
}) {
  const { calm, ...rest } = page;
  return (
    <ScenePage label={allies.region} continueAt={CONTINUE_AT} {...rest}>
      {(play) => <Title allies={allies} calm={calm} {...play} />}
    </ScenePage>
  );
}

function Title({
  allies,
  calm,
  moving,
  fast,
  fadeAt,
}: ScenePlay & { allies: Allies; calm: boolean }) {
  useMoments(moving ? (calm ? TITLE_MOMENT_CALM : TITLE_MOMENT) : null, fast, () =>
    sound.play("ally"),
  );
  const place = fadeAt(0);
  const title = fadeAt(TITLE_AT);
  return (
    <>
      <div className={`flex flex-col items-center gap-4 ${place.className}`} style={place.style}>
        <RegionSign region={allies.region} className="h-24 w-24 [image-rendering:pixelated]" />
        <p className="font-voya-nui text-2xl leading-tight">{allies.region}</p>
      </div>
      <div className="relative isolate mt-6">
        {moving && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 motion-reduce:hidden"
          >
            <Burst count={PIXELS} colors={alliesPixels(allies)} delayMs={TITLE_AT} />
          </div>
        )}
        <h2
          className={`font-voya-nui text-3xl leading-tight text-balance sm:text-4xl ${title.className}`}
          style={title.style}
        >
          {allies.title}
        </h2>
      </div>
    </>
  );
}
