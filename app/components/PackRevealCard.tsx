"use client";

import { useEffect, useState } from "react";
import { character, companionOf } from "../../lib/company/cast";
import { wearChoices, type CompanyView, type WearChoice } from "../../lib/company/choices";
import { newColorLabel, protodermisGain } from "../../lib/revealCopy";
import { lessonText } from "../../lib/story/lessons";
import type { DrawResultItem } from "../../lib/types";
import { useEquipMotion } from "../hooks/useEquipMotion";
import type { WearHandler, Wearing } from "../hooks/useWear";
import { Lesson } from "./Lesson";
import { NewBadges, PassedOn, RarityPill, RevealArt } from "./PackRevealParts";
import { ProtodermisProgressBar } from "./ProtodermisProgressBar";
import { WearMaskButton } from "./WhoWearsIt";

/** What the cards need to put a mask on someone. */
export interface PackWear {
  view: CompanyView;
  onWear: WearHandler;
  wearing: Wearing;
}

/**
 * Whether a pull is a mask to wear that the player didn't have before. Each color is its own,
 * and a companion's is theirs alone.
 */
export function isWearNews(item: DrawResultItem): boolean {
  if (companionOf(item.mask_id, item.color)) return false;
  return item.is_new || newColorLabel(item) !== null;
}

/** A mask's card in the final view of a pack. */
export function PackRevealCard(props: {
  item: DrawResultItem;
  /** Milliseconds before the card fades in. */
  delayMs?: number;
  /** Another card has an equip button: keep its space so the levels line up. */
  alignWithEquip?: boolean;
  wear?: PackWear;
  /** What this mask is the first to show the player. */
  lesson?: "colors" | "leveling";
}) {
  const { item, delayMs = 0, wear, lesson } = props;
  const { motion, play, leave, waiting } = useEquipMotion();
  const [choice, setChoice] = useState<WearChoice | null>(null);

  const wornNow = wear?.view.company.find((m) => m.character === choice?.character)?.worn;
  const wornKey = wornNow ? `${wornNow.mask_id} ${wornNow.color}` : "";
  const wearsIt = wornNow?.mask_id === item.mask_id;
  // Until the page has heard who this pack brought, it can't say who's free to wear it.
  const known = wear?.view.masks.some(
    (m) => m.mask_id === item.mask_id && m.unlocked_colors.includes(item.color),
  );
  // No button if a friend has the only copy. It stays once it's been used, and while you
  // wear the mask, as that's also where you take it off.
  const canEquip =
    wear &&
    isWearNews(item) &&
    (!known ||
      choice !== null ||
      wearChoices({ ...wear.view, maskId: item.mask_id, look: item.color }).some(
        (c) => !c.wearingIt || c.character === "you",
      ));

  // The mask stays on the head until its wearer changes. Checked when what they wear
  // changes, not when `wearsIt` does: it's still false between the snap and the refresh.
  useEffect(() => {
    if (!wornKey.startsWith(`${item.mask_id} `)) leave();
  }, [wornKey, item.mask_id, leave]);

  return (
    <div
      className={
        "relative flex animate-reveal-in flex-col items-center gap-3 rounded-3xl bg-white/80 p-5 pt-8 text-center shadow-float motion-reduce:animate-reveal-fade"
      }
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <RevealArt
        // On someone, it's in the color they wear it in.
        item={motion.active && choice ? { ...item, color: choice.next.color } : item}
        wearer={choice?.character}
        motion={motion}
      />
      <h3 className="text-lg font-semibold tracking-tight text-slate-900">{item.name}</h3>
      <RarityPill rarity={item.rarity} />
      <NewBadges item={item} />
      {lesson && <Lesson id={lesson} text={lessonText[lesson]} />}
      <PassedOn item={item} />
      {/* Pinned to the bottom, so cards of different content line up. */}
      <div className="mt-auto flex w-full flex-col items-center gap-3">
        <ProtodermisProgressBar
          name={item.name}
          level={item.final_level_after}
          protodermis={item.final_essence_remaining}
          rarity={item.rarity}
          gain={protodermisGain(item)}
          leveledUp={item.final_level_after > item.level_before}
        />

        {canEquip ? (
          <div>
            {/* The head and eyes say it on screen. */}
            <p className="sr-only" role="status">
              {choice && wearsIt && !waiting
                ? `${character(choice.character).name} ${choice.character === "you" ? "wear" : "wears"} ${item.name} now.`
                : ""}
            </p>
            <WearMaskButton
              maskId={item.mask_id}
              look={item.color}
              view={wear.view}
              busy={!known || wear.wearing !== null || waiting}
              label={waiting ? "Equipping…" : "Equip mask"}
              variant="secondary"
              onChoose={(picked) => {
                setChoice(picked);
                void play(() =>
                  wear.onWear(picked.character, picked.next.mask_id, picked.next.color),
                );
              }}
              onTakeOff={() => void wear.onWear("you", null)}
            />
          </div>
        ) : (
          // Only side by side is there a neighbour to line up with.
          props.alignWithEquip && <div aria-hidden="true" className="hidden h-9 md:block" />
        )}
      </div>
    </div>
  );
}
