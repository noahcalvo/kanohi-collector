"use client";

import { BookOpen, ChevronRight, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { getBuffDescription } from "../../lib/clientConstants";
import { OLD_MASK } from "../../lib/company/cast";
import { freeColors, wearChoices } from "../../lib/company/choices";
import { OLD_MASK_BACK_ON, maskName } from "../../lib/labels";
import { compareMaskIds } from "../../lib/maskOrder";
import { CHRONICLER, PAGE, entryText, entryTitle } from "../../lib/story/chronicleText";
import { CROSSING } from "../../lib/story/ferry";
import { lessonText } from "../../lib/story/lessons";
import { maskStory } from "../../lib/story/maskStories";
import { DECKS } from "../../lib/tutorial/copy";
import { getStarterMaskRenderInfo, isStarterMaskId } from "../../lib/tutorial/starterMasks";
import type { Worn } from "../../lib/types";
import { useEquipMotion } from "../hooks/useEquipMotion";
import { powerOf } from "../lib/companyPower";
import { tryOn, type ReflectionStory } from "../lib/reflection";
import { Appointed } from "./Appointed";
import { Button } from "./Button";
import { ColorPicker } from "./ColorPicker";
import type { CompanyProps } from "./Company";
import { InlineNotice } from "./InlineNotice";
import { Lesson } from "./Lesson";
import { MaskThumb } from "./MaskThumb";
import { Passage } from "./Passage";
import { Reflection } from "./Reflection";
import { wearNotes } from "./WhoWearsIt";

/** How long you see the mask on you before the sheet goes. */
const LINGER_MS = 350;

/** A mask being tried on. Null is your old one, and without a look it's in its usual color. */
type Picked = { maskId: string | null; look: string | null };

/**
 * Your own card: try masks on your reflection, and wear one once you're sure. Behind it is the
 * story of the mask you're trying on, or a memory for your old one. Reading changes nothing.
 */
export function PlayerCard({
  view,
  chronicler,
  reflectionStory: story,
  onWear,
  wearing,
  error,
  refreshError,
  onDismissError,
  onClose,
}: CompanyProps & { onClose: () => void }) {
  const rowId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const worn = view.company.find((member) => member.character === "you")?.worn ?? null;

  // Nothing is saved until you ask. Until you've picked something it's what you wear.
  const [draft, setDraft] = useState<Picked | null>(null);
  const pick = draft ?? { maskId: worn?.mask_id ?? null, look: worn?.color ?? null };
  const masks = view.masks
    .filter(
      (mask) =>
        mask.owned_count > 0 && freeColors(mask.mask_id, view.company, view.masks).length > 0,
    )
    .sort((a, b) => compareMaskIds(a.mask_id, b.mask_id));
  const picked = masks.find((mask) => mask.mask_id === pick.maskId);
  const look = pick.look ?? picked?.equipped_color ?? "";
  const choice =
    picked &&
    wearChoices({ ...view, maskId: picked.mask_id, look }).find((c) => c.character === "you");
  const colors = picked ? freeColors(picked.mask_id, view.company, view.masks) : [];
  const { shown, changed } = tryOn(worn, pick.maskId, choice);
  const power = shown && powerOf("you", shown, view.masks);
  const legend =
    shown && isStarterMaskId(shown.mask_id) ? getStarterMaskRenderInfo(shown.mask_id).power : null;

  const { motion, play, waiting } = useEquipMotion({ onHead: true });
  // What the server has saved, until the sheet goes. Your old mask is a null in there.
  const [accepted, setAccepted] = useState<{ target: Worn | null } | null>(null);
  const saving = waiting || wearing !== null;
  const busy = saving || accepted !== null;
  const save = async () => {
    if (!changed || busy) return;
    const saved = await play(() => onWear("you", shown?.mask_id ?? null, shown?.color));
    if (saved) setAccepted({ target: shown });
    else setDraft(null);
  };

  // The snap and the refreshed page come in either order, and the sheet waits for both.
  useEffect(() => {
    if (!accepted || saving || !isSame(accepted.target, worn)) return;
    const timer = window.setTimeout(onClose, LINGER_MS);
    return () => window.clearTimeout(timer);
  }, [accepted, saving, worn, onClose]);

  // It's saved, but the page couldn't be refreshed. There's nothing left to press but Close.
  const stale = accepted !== null && !saving && Boolean(refreshError);
  const asking = (changed || busy) && !stale;
  const asked = useRef(false);
  useEffect(() => {
    // The button that was pressed leaves with the question.
    if (asked.current && !asking && document.activeElement === document.body) {
      cardRef.current?.closest<HTMLElement>("[tabindex]")?.focus({ preventScroll: true });
    }
    asked.current = asking;
  }, [asking]);

  // What you were trying on is still there when you come back.
  const [reading, setReading] = useState(false);
  const linkRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const wasReading = useRef(false);
  useEffect(() => {
    if (reading) headingRef.current?.focus();
    else if (wasReading.current) linkRef.current?.focus();
    wasReading.current = reading;
  }, [reading]);
  const met = view.company
    .map((member) => member.character)
    .filter((id) => !view.unmet.includes(id));
  const note = shown ? maskStory(shown.mask_id, met) : story && memoryOf(story);

  const page = reading && note && (
    <div className="flex flex-col items-center pt-1 text-center">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-xl font-semibold tracking-tight focus:outline-none"
      >
        {PAGE.title}
      </h2>
      {chronicler && <p className="mt-2 text-sm text-slate-600 text-balance">{PAGE.chronicler}</p>}
      <Reflection worn={shown} />
      <h3 className="mb-3 text-lg font-semibold tracking-tight">{note.title}</h3>
      <Passage text={note.text} />
      {!shown && story === "crossing" && <Appointed />}
      <Button variant="secondary" className="mt-6" onClick={() => setReading(false)}>
        Back
      </Button>
    </div>
  );

  const picker = (
    <div className="flex flex-col items-center pt-1 text-center">
      <h2 className="text-xl font-semibold tracking-tight">You</h2>
      {chronicler && <p className="text-sm text-slate-600">{CHRONICLER}</p>}
      <Reflection worn={shown} expanded motion={motion} />

      {/* Holds its place, so the masks don't move away from the finger that picks one. */}
      <div role="status" aria-atomic="true" className="min-h-28 text-pretty">
        {changed && !accepted && <span className="sr-only">Preview</span>}
        {shown && power ? (
          <>
            <p>
              <span className="font-semibold">{maskName(shown.mask_id)}</span>{" "}
              <span className="text-sm text-slate-600">level {power.level}</span>
            </p>
            {legend && <p className="text-sm text-slate-600">{legend}</p>}
            <p className="mt-1 font-semibold text-emerald-700">
              {[power.value, power.share].filter(Boolean).join(" · ")}
            </p>
            {picked && power.share && (
              <p className="text-sm text-slate-600">{getBuffDescription(picked.buff_type)}</p>
            )}
            {choice &&
              wearNotes(choice, look).map((note) => (
                <p key={note} className="mt-1 text-xs text-slate-600">
                  {note}
                </p>
              ))}
          </>
        ) : (
          <>
            <p className="font-semibold">Your old mask</p>
            <p className="text-sm text-slate-600">It has no power. It&apos;s still yours.</p>
          </>
        )}
      </div>

      {error && (
        <div className="mt-3 w-full text-left">
          <InlineNotice tone="error" message={error} actionLabel="Dismiss" onAction={onDismissError} />
        </div>
      )}
      {stale && refreshError && (
        <div className="mt-3 w-full text-left">
          <InlineNotice tone="error" message={refreshError} />
        </div>
      )}

      <Lesson
        id="wearer"
        when={masks.length > 0}
        text={lessonText.wearerOnYours}
        className="mt-4 w-full"
      />

      <h3 id={rowId} className="sr-only">
        You can wear
      </h3>
      <div
        role="group"
        aria-labelledby={rowId}
        className="mt-3 flex w-full gap-2 overflow-x-auto overscroll-x-contain rounded-3xl bg-slate-50 p-2"
      >
        <MaskThumb
          compact
          old
          mask={{ mask_id: OLD_MASK.mask_id, transparent: false }}
          color={OLD_MASK.color}
          label="Your old mask"
          caption=""
          picked={!shown}
          worn={!worn}
          busy={busy}
          onPick={() => setDraft({ maskId: null, look: null })}
        />
        {masks.length > 0 && (
          <span aria-hidden="true" className="my-1 shrink-0 border-r border-slate-200" />
        )}
        {masks.map((mask) => {
          const wearsIt = mask.mask_id === worn?.mask_id;
          const usual = wearsIt ? worn.color : mask.equipped_color;
          return (
            <MaskThumb
              key={mask.mask_id}
              compact
              mask={mask}
              color={mask === picked && choice ? choice.next.color : usual}
              label={mask.name}
              caption=""
              picked={mask === picked}
              worn={wearsIt}
              busy={busy}
              onPick={() =>
                setDraft({ maskId: mask.mask_id, look: wearsIt ? worn.color : null })
              }
            />
          );
        })}
      </div>

      {(masks.length > 0 || asking) && (
        // Holds its place too, as the sheet stands on the bottom of the screen.
        <div className="mt-2 flex min-h-[5.75rem] w-full flex-col items-center justify-center gap-3">
          {colors.length > 1 && choice && (
            <ColorPicker
              maskId={choice.next.mask_id}
              colors={colors}
              currentColor={choice.next.color}
              busy={busy}
              onSelectColor={(maskId, color) => setDraft({ maskId, look: color })}
            />
          )}
          {asking ? (
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="secondary" busy={busy} onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button busy={busy} onClick={() => void save()}>
                {busy ? "Equipping…" : shown ? "Wear mask" : OLD_MASK_BACK_ON}
              </Button>
            </div>
          ) : (
            !stale && (
              <p className="text-sm text-slate-500">Tap a mask to see what it would give.</p>
            )
          )}
        </div>
      )}

      {note && (
        <button
          ref={linkRef}
          type="button"
          // Not disabled: that would drop its focus.
          aria-disabled={busy || undefined}
          onClick={() => {
            if (!busy) setReading(true);
          }}
          className="mt-4 flex min-h-11 w-full items-center gap-2 border-t border-slate-200/70 pt-3 text-sm font-semibold text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 aria-disabled:cursor-default aria-disabled:opacity-60"
        >
          <BookOpen aria-hidden="true" size={16} />
          {note.title}
          <ChevronRight aria-hidden="true" className="ml-auto size-4" />
        </button>
      )}
    </div>
  );

  return (
    <div ref={cardRef} className="relative">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute -right-1 -top-1 z-10 flex size-11 items-center justify-center rounded-full bg-white shadow-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
      >
        <X aria-hidden="true" size={18} />
      </button>

      {page || picker}
    </div>
  );
}

/** What your old mask takes you back to. */
function memoryOf(story: ReflectionStory): { title: string; text: string } {
  return story === "beach"
    ? { title: "The beach", text: DECKS.beach[1].paragraphs.join("\n\n") }
    : { title: entryTitle(CROSSING), text: entryText(CROSSING) };
}

function isSame(a: Worn | null, b: Worn | null): boolean {
  return a?.mask_id === b?.mask_id && a?.color === b?.color;
}
