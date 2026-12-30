"use client";

import { useEffect, useId, useRef, useState } from "react";
import { character as castMember, isCompanion } from "../../lib/company/cast";
import { wearChoices } from "../../lib/company/choices";
import { favor, fullPowerAt, wearable } from "../../lib/company/rules";
import { favorLine, favorRule, maskName, titleOf } from "../../lib/labels";
import { compareMaskIds } from "../../lib/maskOrder";
import { lessonText } from "../../lib/story/lessons";
import type { CharacterId, CollectionMask, Worn } from "../../lib/types";
import { useEquipMotion } from "../hooks/useEquipMotion";
import { powerOf } from "../lib/companyPower";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";
import type { CompanyProps } from "./Company";
import { FaceButton } from "./FaceButton";
import { InlineNotice } from "./InlineNotice";
import { Lesson } from "./Lesson";
import { MaskThumb } from "./MaskThumb";
import { PlayerCard } from "./PlayerCard";
import { RegionSign } from "./RegionSign";
import { Sheet } from "./Sheet";
import { WearPower, wearNotes } from "./WhoWearsIt";

type CardProps = CompanyProps & { character: CharacterId; onClose: () => void };

/** One character up close, over the page. */
export function CharacterView(props: CardProps) {
  return (
    <Sheet
      label={castMember(props.character).name}
      placement={props.character === "you" ? "bottom" : "center"}
      onClose={props.onClose}
    >
      <CharacterCard {...props} />
    </Sheet>
  );
}

export function CharacterCard(props: CardProps) {
  return props.character === "you" ? <PlayerCard {...props} /> : <FriendCard {...props} />;
}

/** Who someone is, what they wear, and what else they can wear. */
function FriendCard({
  character,
  view,
  onWear,
  wearing,
  error,
  onDismissError,
  onClose,
}: CardProps) {
  const rowId = useId();
  const { name, region } = castMember(character);
  const title = titleOf(character);
  const worn = view.company.find((member) => member.character === character)?.worn ?? null;
  const wornKey = worn ? `${worn.mask_id} ${worn.color}` : "";

  const { motion, play, waiting, equipping } = useEquipMotion({ onHead: true });
  // What was just picked, until the page knows they wear it.
  const [putOn, setPutOn] = useState<Worn | null>(null);
  useEffect(() => setPutOn(null), [wornKey]);
  // The words change when the mask snaps on, even if the page hears about it before.
  const settledRef = useRef(worn);
  if (!waiting) settledRef.current = putOn ?? worn;
  const settled = settledRef.current;

  const [pickedId, setPickedId] = useState(worn?.mask_id ?? null);
  const masks = masksFor(character, view.masks);
  const canChoose = masks.length > 1;
  const picked = masks.find((mask) => mask.mask_id === pickedId);
  const look = picked?.equipped_color ?? "standard";
  const choice =
    picked &&
    wearChoices({ ...view, maskId: picked.mask_id, look }).find((c) => c.character === character);

  const busy = wearing !== null || waiting;
  const putOnMask = async (next: Worn) => {
    setPutOn(next);
    const saved = await play(() => onWear(character, next.mask_id, next.color));
    if (!saved) setPutOn(null);
  };

  const found = favor(character, view.masks);
  const goal = fullPowerAt(character);
  const power = settled && powerOf(character, settled, view.masks, view.hasFavorites);
  // Said once: below, if it comes from favor.
  const share = goal !== null && found >= goal ? null : power?.share;

  return (
    <div className="flex flex-col items-center pt-2 text-center">
      <FaceButton character={character} motion={motion} equipping={equipping}>
        <CharacterHead
          character={character}
          worn={putOn ?? worn}
          size="xl"
          motion={motion}
          answers
        />
      </FaceButton>
      <h2 className="mt-3 text-xl font-semibold tracking-tight">{name}</h2>
      {title && (
        <p className="flex items-center gap-1.5 text-sm text-slate-600">
          {region && <RegionSign region={region} />}
          {title}
        </p>
      )}

      <div role="status" className="mt-2">
        {settled && power && (
          <>
            <p>
              <span className="font-semibold">{maskName(settled.mask_id)}</span>
              {power.level !== null && (
                <>
                  {" "}
                  <span className="text-sm text-slate-600">level {power.level}</span>
                </>
              )}
            </p>
            <p className="text-sm font-semibold text-emerald-700">
              {[power.value, share].filter(Boolean).join(" · ")}
            </p>
          </>
        )}
      </div>

      {goal !== null && (
        <div className="mt-2">
          <div aria-hidden="true" className="flex justify-center gap-1.5">
            {Array.from({ length: goal }, (_, index) => (
              <span
                key={index}
                className={`h-2 w-2 rounded-full ${index < found ? "bg-emerald-500" : "bg-slate-200"}`}
              />
            ))}
          </div>
          <p className="mt-1 text-sm text-slate-600">{favorLine(character, found)}</p>
          {found < goal && (
            <p className="mx-auto mt-1 max-w-[34ch] text-xs text-slate-500 text-pretty">
              {favorRule(character)}
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="mt-3 w-full text-left">
          <InlineNotice tone="error" message={error} actionLabel="Dismiss" onAction={onDismissError} />
        </div>
      )}

      <Lesson
        id="wearer"
        when={canChoose}
        text={lessonText.wearerOnCard}
        className="mt-4 w-full"
      />

      {/* A companion's mask is the only one they wear. */}
      {!isCompanion(character) && masks.length > 0 && (
        <div className="mt-4 w-full">
          <h3 id={rowId} className="text-left text-sm font-semibold">
            {name} can wear
          </h3>
          {/* The padding keeps rings from being cut off where the row scrolls. */}
          <div
            role="group"
            aria-labelledby={rowId}
            className="-mx-5 mt-1 flex gap-2 overflow-x-auto overscroll-x-contain px-5 py-1"
          >
            {masks.map((mask) => (
              <MaskThumb
                key={mask.mask_id}
                mask={mask}
                label={mask.name}
                caption={mask.name}
                color={wearable(character, [mask])[0].color}
                picked={mask === picked}
                onPick={() => setPickedId(mask.mask_id)}
              />
            ))}
          </div>
        </div>
      )}

      {canChoose && (
        // Holds its place, so the masks don't move away from the finger that picks one.
        <div className="mt-2 flex min-h-24 w-full flex-col items-center justify-center">
          {choice && !choice.wearingIt ? (
            <>
              <div className="mt-1">
                <WearPower choice={choice} hasFavorites={view.hasFavorites} />
              </div>
              {wearNotes(choice, look).map((note) => (
                <p key={note} className="mt-1 text-xs text-slate-600">
                  {note}
                </p>
              ))}
              <Button
                size="sm"
                className="mt-2"
                busy={busy}
                onClick={() => void putOnMask(choice.next)}
              >
                {waiting ? "Equipping…" : "Equip mask"}
              </Button>
            </>
          ) : (
            <p className="text-sm text-slate-500">Tap a mask to see what it would give.</p>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}

/** What a friend can choose from. */
function masksFor(character: CharacterId, masks: CollectionMask[]): CollectionMask[] {
  const fits = wearable(character, masks).map(
    ({ mask_id }) => masks.find((m) => m.mask_id === mask_id)!,
  );
  return [...fits].sort((a, b) => compareMaskIds(a.mask_id, b.mask_id));
}
