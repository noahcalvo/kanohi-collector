"use client";

import { useEffect } from "react";
import { formatBuffValue } from "../../lib/clientConstants";
import { character } from "../../lib/company/cast";
import { wearChoices, type CompanyView, type WearChoice } from "../../lib/company/choices";
import {
  OLD_MASK_BACK_ON,
  YOURS_GOES_BACK,
  YOURS_TURNS_GRAY,
  colorTakenLine,
  limitLine,
  nowWearing,
  shareLabel,
} from "../../lib/labels";
import { masks as maskDefs } from "../../lib/staticData";
import { lessonText } from "../../lib/story/lessons";
import { usePopup } from "../hooks/usePopup";
import { useTapGuard } from "../hooks/useTapGuard";
import { maskImageUrl, preloadImages } from "../lib/preloadImages";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";
import { HEAD_IMAGES } from "./Head";
import { Lesson } from "./Lesson";
import { Sheet } from "./Sheet";

/** What to know before giving someone a mask. `look` is the color you picked for it. */
export function wearNotes(choice: WearChoice, look: string): string[] {
  const def = maskDefs.find((m) => m.mask_id === choice.next.mask_id);
  return [
    choice.colorTakenBy && colorTakenLine(choice.colorTakenBy, look),
    choice.yourFallback === "gray" && YOURS_TURNS_GRAY,
    choice.yourFallback === "old" && YOURS_GOES_BACK,
    def && choice.limitThanksTo.length > 0 && limitLine(def.buff_type, choice.limitThanksTo),
  ].filter((note): note is string => Boolean(note));
}

/** What a mask gives on someone, such as "+1 pack storage" and "Half power". */
export function WearPower({
  choice,
  hasFavorites = false,
}: {
  choice: WearChoice;
  hasFavorites?: boolean;
}) {
  const def = maskDefs.find((m) => m.mask_id === choice.next.mask_id);
  if (!def) return null;
  return (
    <>
      <span className="block text-[13px] font-semibold text-emerald-700">
        {formatBuffValue(def.buff_type, choice.value, hasFavorites)}
      </span>
      <span className="block text-xs text-slate-500">
        {shareLabel(def.buff_type, choice.share)}
      </span>
    </>
  );
}

export function WearChoiceList({
  choices,
  look,
  hasFavorites,
  onChoose,
}: {
  choices: WearChoice[];
  look: string;
  hasFavorites?: boolean;
  onChoose: (choice: WearChoice) => void;
}) {
  return (
    <ul className="divide-y divide-slate-100">
      {choices.map((choice) => (
        <li key={choice.character} className="py-1">
          <button
            type="button"
            // Not disabled, so it can still be reached and read.
            aria-disabled={choice.wearingIt || undefined}
            onClick={() => {
              if (!choice.wearingIt) onChoose(choice);
            }}
            className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors ease-out hover:bg-sky-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 aria-disabled:cursor-default aria-disabled:hover:bg-transparent"
          >
            <CharacterHead character={choice.character} worn={choice.now} size="xs" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{character(choice.character).name}</span>
              <span className="block text-xs text-slate-500">
                {choice.wearingIt
                  ? "Wearing it now"
                  : nowWearing(choice.now, choice.next.mask_id)}
              </span>
              {!choice.wearingIt &&
                wearNotes(choice, look).map((note) => (
                  <span key={note} className="mt-1 block text-xs text-slate-600">
                    {note}
                  </span>
                ))}
            </span>
            <span className="max-w-[42%] shrink-0 text-right">
              <WearPower choice={choice} hasFavorites={hasFavorites} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The button that asks who should wear a mask, and the list it opens. */
export function WearMaskButton({
  maskId,
  look,
  view,
  busy,
  label,
  variant,
  className,
  onChoose,
  onTakeOff,
}: {
  maskId: string;
  look: string;
  view: CompanyView;
  busy: boolean;
  label: string;
  variant: "primary" | "secondary";
  className?: string;
  onChoose: (choice: WearChoice) => void;
  /** Puts your old mask back on. */
  onTakeOff: () => void;
}) {
  const { open, show, close, triggerRef } = usePopup();
  const tapGuard = useTapGuard();
  const choices = open ? wearChoices({ maskId, look, ...view }) : [];
  const yours = choices.find((choice) => choice.character === "you");

  // The mask goes on in the wearer's color the moment they're picked.
  useEffect(() => {
    if (!open) return;
    const colors = wearChoices({ maskId, look, ...view }).map((choice) => choice.next.color);
    void preloadImages([...HEAD_IMAGES, ...colors.map((color) => maskImageUrl(maskId, color))]);
  }, [open, maskId, look, view]);

  return (
    <>
      <Button
        ref={triggerRef}
        variant={variant}
        size="sm"
        className={className}
        aria-haspopup="dialog"
        onClick={show}
        onClickCapture={tapGuard.onClickCapture}
        onPointerDown={tapGuard.onPointerDown}
        onPointerMove={tapGuard.onPointerMove}
        onPointerCancel={tapGuard.onPointerCancel}
        busy={busy}
      >
        {label}
      </Button>
      {open && (
        <Sheet label="Who wears it?" onClose={close}>
          <h2 className="px-2 text-lg font-semibold tracking-tight">Who wears it?</h2>
          <Lesson id="wearer" text={lessonText.wearer} className="mt-2" />
          <div className="mt-2">
            <WearChoiceList
              choices={choices}
              look={look}
              hasFavorites={view.hasFavorites}
              onChoose={(choice) => {
                close();
                onChoose(choice);
              }}
            />
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {yours?.now?.mask_id === maskId && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  close();
                  onTakeOff();
                }}
              >
                {OLD_MASK_BACK_ON}
              </Button>
            )}
            <Button variant="quiet" size="sm" onClick={close}>
              Cancel
            </Button>
          </div>
        </Sheet>
      )}
    </>
  );
}
