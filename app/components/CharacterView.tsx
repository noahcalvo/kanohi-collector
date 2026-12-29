"use client";

import { useEffect, useId, useRef, useState } from "react";
import { character as castMember } from "../../lib/company/cast";
import { freeColors, wearChoices } from "../../lib/company/choices";
import { favor, fullPowerAt, wearable } from "../../lib/company/rules";
import { OLD_MASK_BACK_ON, colorLabel, favorLine, favorRule, maskName, titleOf } from "../../lib/labels";
import { compareMaskIds } from "../../lib/maskOrder";
import { CHRONICLER } from "../../lib/story/chronicleText";
import { lessonText } from "../../lib/story/lessons";
import type { CharacterId, CollectionMask, Worn } from "../../lib/types";
import { useEquipMotion } from "../hooks/useEquipMotion";
import { powerOf } from "../lib/companyPower";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";
import { ColoredMask } from "./ColoredMask";
import { ColorPicker } from "./ColorPicker";
import type { CompanyProps } from "./Company";
import { InlineNotice } from "./InlineNotice";
import { Lesson } from "./Lesson";
import { RegionSign } from "./RegionSign";
import { Sheet } from "./Sheet";
import { WearPower, wearNotes } from "./WhoWearsIt";

type CardProps = CompanyProps & { character: CharacterId; onClose: () => void };

/** One character up close, over the page. */
export function CharacterView(props: CardProps) {
  return (
    <Sheet label={castMember(props.character).name} onClose={props.onClose}>
      <CharacterCard {...props} />
    </Sheet>
  );
}

/** Who someone is, what they wear, and what else they can wear. */
export function CharacterCard({
  character,
  view,
  chronicler,
  onWear,
  wearing,
  error,
  onDismissError,
  onClose,
}: CardProps) {
  const rowId = useId();
  const { name, region } = castMember(character);
  const isYou = character === "you";
  const title = isYou ? chronicler && CHRONICLER : titleOf(character);
  const worn = view.company.find((member) => member.character === character)?.worn ?? null;
  const wornKey = worn ? `${worn.mask_id} ${worn.color}` : "";

  const { motion, play, waiting } = useEquipMotion({ stays: true, onHead: true });
  // What was just picked, until the page knows they wear it. Your old mask is null.
  const [putOn, setPutOn] = useState<{ worn: Worn | null } | null>(null);
  useEffect(() => setPutOn(null), [wornKey]);
  // The words change when the mask snaps on, even if the page hears about it before.
  const settledRef = useRef(worn);
  if (!waiting) settledRef.current = putOn ? putOn.worn : worn;
  const settled = settledRef.current;

  const [pick, setPick] = useState({ maskId: worn?.mask_id ?? null, look: worn?.color ?? null });
  const masks = masksFor(character, view.masks);
  const canChoose = masks.length > (isYou ? 0 : 1);
  const picked = masks.find((mask) => mask.mask_id === pick.maskId);
  const look = pick.look ?? picked?.equipped_color ?? "standard";
  const choice =
    picked &&
    wearChoices({ ...view, maskId: picked.mask_id, look }).find((c) => c.character === character);
  const colors = isYou && picked ? freeColors(picked.mask_id, view.company, view.masks) : [];

  const busy = wearing !== null || waiting;
  const putOnMask = async (next: Worn | null) => {
    setPutOn({ worn: next });
    const saved = await play(() => onWear(character, next?.mask_id ?? null, next?.color));
    if (!saved) setPutOn(null);
  };

  const found = favor(character, view.masks);
  const goal = fullPowerAt(character);
  const power = settled && powerOf(character, settled, view.masks);
  // Said once: below, if it comes from favor.
  const share = goal !== null && found >= goal ? null : power?.share;

  return (
    <div className="flex flex-col items-center pt-2 text-center">
      <CharacterHead
        character={character}
        worn={putOn ? putOn.worn : worn}
        size="xl"
        motion={motion}
      />
      <h2 className="mt-3 text-xl font-semibold tracking-tight">{name}</h2>
      {title && (
        <p className="flex items-center gap-1.5 text-sm text-slate-600">
          {region && <RegionSign region={region} />}
          {title}
        </p>
      )}

      <div role="status" className="mt-2">
        {settled && power ? (
          <>
            <p>
              <span className="font-semibold">
                {isYou && `${colorLabel(settled.color)} `}
                {maskName(settled.mask_id)}
              </span>{" "}
              <span className="text-sm text-slate-600">level {power.level}</span>
            </p>
            <p className="text-sm font-semibold text-emerald-700">
              {[power.value, share].filter(Boolean).join(" · ")}
            </p>
          </>
        ) : (
          <>
            <p className="font-semibold">Your old mask</p>
            <p className="text-sm text-slate-600">It has no power. It&apos;s still yours.</p>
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
        text={isYou ? lessonText.wearerOnYours : lessonText.wearerOnCard}
        className="mt-4 w-full"
      />

      {masks.length > 0 && (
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
                color={
                  isYou
                    ? mask === picked && choice
                      ? choice.next.color
                      : mask.equipped_color
                    : wearable(character, [mask])[0].color
                }
                picked={mask === picked}
                onPick={() => setPick({ maskId: mask.mask_id, look: null })}
              />
            ))}
          </div>
        </div>
      )}

      {canChoose && (
        // Holds its place, so the masks don't move away from the finger that picks one.
        <div
          className={`mt-2 flex w-full flex-col items-center justify-center ${isYou ? "min-h-32" : "min-h-24"}`}
        >
          {colors.length > 1 && choice && (
            <ColorPicker
              maskId={choice.next.mask_id}
              colors={colors}
              currentColor={choice.next.color}
              onSelectColor={(maskId, color) => setPick({ maskId, look: color })}
              busy={busy}
            />
          )}
          {choice && !choice.wearingIt ? (
            <>
              <div className="mt-1">
                <WearPower choice={choice} />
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
        {isYou && worn && (
          <Button variant="secondary" size="sm" busy={busy} onClick={() => void putOnMask(null)}>
            {OLD_MASK_BACK_ON}
          </Button>
        )}
        <Button variant={isYou && worn ? "quiet" : "secondary"} size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  );
}

function MaskThumb({
  mask,
  color,
  picked,
  onPick,
}: {
  mask: CollectionMask;
  color: string;
  picked: boolean;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={mask.name}
      aria-pressed={picked}
      onClick={onPick}
      className="w-[4.75rem] shrink-0 rounded-2xl text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
    >
      <span
        className={`block rounded-2xl border-2 p-1.5 transition-colors ease-out ${
          picked ? "border-sky-300 bg-sky-50" : "border-transparent bg-slate-50 hover:bg-sky-50"
        }`}
      >
        <ColoredMask
          maskId={mask.mask_id}
          color={color}
          transparent={mask.transparent}
          alt=""
          className="aspect-square w-full"
        />
      </span>
      <span className="mt-0.5 block text-xs text-slate-600">{mask.name}</span>
    </button>
  );
}

/** What someone can choose from: you have every mask you own. */
function masksFor(character: CharacterId, masks: CollectionMask[]): CollectionMask[] {
  const fits =
    character === "you"
      ? masks.filter((mask) => mask.owned_count > 0)
      : wearable(character, masks).map(({ mask_id }) => masks.find((m) => m.mask_id === mask_id)!);
  return [...fits].sort((a, b) => compareMaskIds(a.mask_id, b.mask_id));
}
