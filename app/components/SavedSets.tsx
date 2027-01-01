"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type MutableRefObject } from "react";
import { HOME_VILLAGES, character } from "../../lib/company/cast";
import type { CompanyView } from "../../lib/company/choices";
import { isWorn, setView } from "../../lib/company/sets";
import { maskName, yourMask } from "../../lib/labels";
import { bestPowers } from "../../lib/powers";
import { SHRINE_WORDS } from "../../lib/story/shrine";
import type { CollectionMask, CompanyMember } from "../../lib/types";
import type { useSavedSets } from "../hooks/useSavedSets";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";
import { InlineNotice } from "./InlineNotice";
import { Sheet, SheetClose } from "./Sheet";

interface SetListProps {
  view: CompanyView<CollectionMask>;
  /** One for each place, null where nothing is saved. */
  sets: (CompanyMember[] | null)[];
  state: ReturnType<typeof useSavedSets>;
}

/** The shrine: a few places for what the whole company wears, to save it and switch to it. */
export function SavedSets({ onClose, ...list }: SetListProps & { onClose: () => void }) {
  return (
    <Sheet label={SHRINE_WORDS.title} placement="bottom" onClose={onClose}>
      <div className="relative">
        <SheetClose onClose={onClose} />
        <h2 className="text-xl font-semibold tracking-tight">{SHRINE_WORDS.title}</h2>
        <SetList {...list} />
      </div>
    </Sheet>
  );
}

/** What's in the sheet, on its own for the tests, as PowerList is. */
export function SetList({ view, sets, state }: SetListProps) {
  const [open, setOpen] = useState<number | null>(null);
  const worn = sets.map((set) => set !== null && isWorn(set, view.company, view.masks));
  const unsaved = !worn.includes(true);
  // Kept here, as an empty place becomes a different element once something is saved in it.
  const pressedRef = useRef<number | null>(null);
  return (
    <>
      <p className="mb-2 mt-0.5 pr-12 text-sm text-slate-600 text-pretty">
        {unsaved ? SHRINE_WORDS.unsaved : SHRINE_WORDS.rests}
      </p>
      {state.error && (
        <InlineNotice
          tone="error"
          message={state.error}
          actionLabel="Dismiss"
          onAction={state.clearError}
        />
      )}
      <ul className="divide-y divide-slate-100">
        {sets.map((set, place) => {
          const actions = {
            place,
            pressedRef,
            worn: worn[place],
            unsaved,
            busy: state.saving !== null,
            onWear: () => state.wear(place),
            onSave: () => state.save(place),
          };
          return set ? (
            <SavedSet
              key={place}
              view={setView(set, view)}
              open={open === place}
              onToggle={() => setOpen(open === place ? null : place)}
              actions={actions}
            />
          ) : (
            <li key={place} className="flex items-center gap-4 py-4">
              <span
                aria-hidden="true"
                className="block size-24 shrink-0 rounded-3xl border-2 border-dashed border-slate-200"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-600 text-pretty">
                  {unsaved ? SHRINE_WORDS.empty : SHRINE_WORDS.emptyWhenSaved}
                </p>
                <Actions {...actions} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

type ActionProps = {
  place: number;
  /** The place whose button was pressed last, which takes focus once its set is on. */
  pressedRef: MutableRefObject<number | null>;
  /** What's saved here, in words that tell it from the others. Left out if nothing is. */
  saved?: string;
  worn: boolean;
  /** What everyone wears isn't in any of the places. */
  unsaved: boolean;
  busy: boolean;
  onWear: () => Promise<boolean>;
  onSave: () => Promise<boolean>;
};

function SavedSet({
  view,
  open,
  onToggle,
  actions,
}: {
  /** Only who is in the set. */
  view: CompanyView<CollectionMask>;
  open: boolean;
  onToggle: () => void;
  actions: Omit<ActionProps, "saved">;
}) {
  const othersId = useId();
  const yours = view.company.find((member) => member.character === "you")?.worn ?? null;
  const others = view.company.filter((member) => member.character !== "you");
  const [best, second] = bestPowers(view);
  const mask = yourMask(yours);
  const saved = [mask, ...[best, second].filter(Boolean).map(({ name, total }) => `${name} ${total}`)];

  const summary = best ? (
    <>
      {/* The picture says it to everyone else. */}
      <span className="sr-only">{mask}, </span>
      <span className="block text-xs text-slate-600">{best.name}</span>{" "}
      <span className="block font-semibold leading-6 text-emerald-700">{best.total}</span>{" "}
      {second && (
        <span className="block text-xs text-slate-600">
          {second.name} {second.total}
        </span>
      )}
    </>
  ) : (
    <span className="block font-semibold leading-6">{mask}</span>
  );

  return (
    <li className="py-4">
      <div className="flex items-center gap-4">
        {/* The same as the button beside it, for whoever taps the picture. */}
        <span
          aria-hidden="true"
          className={`block w-24 shrink-0 ${others.length > 0 ? "cursor-pointer" : ""}`}
          onClick={others.length > 0 ? onToggle : undefined}
        >
          <CharacterHead character="you" worn={yours} size="fill" />
        </span>
        <div className="min-w-0 flex-1">
          {others.length > 0 ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={open ? othersId : undefined}
              onClick={onToggle}
              className="press flex w-full items-center gap-3 rounded-2xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
            >
              <span className="min-w-0 flex-1">{summary}</span>
              <ChevronDown
                aria-hidden="true"
                className={`size-4 shrink-0 text-slate-400 transition-transform duration-300 ease-out motion-reduce:transition-none ${
                  open ? "rotate-180" : ""
                }`}
              />
            </button>
          ) : (
            <div>{summary}</div>
          )}
          <Actions {...actions} saved={saved.join(", ")} />
        </div>
      </div>
      {open && others.length > 0 && (
        <div id={othersId} className="animate-reveal-fade [animation-duration:300ms]">
          <Others members={others} />
        </div>
      )}
    </li>
  );
}

function Actions({ place, pressedRef, saved, worn, unsaved, busy, onWear, onSave }: ActionProps) {
  const [asking, setAsking] = useState(false);
  const saveRef = useRef<HTMLButtonElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const wornRef = useRef<HTMLParagraphElement>(null);

  // The button that was pressed is gone, and focus with it.
  const wasAsking = useRef(false);
  useEffect(() => {
    if (asking !== wasAsking.current) (asking ? questionRef : saveRef).current?.focus();
    wasAsking.current = asking;
  }, [asking]);
  // Saved in another place, there's nothing left to ask.
  useEffect(() => {
    if (!unsaved) setAsking(false);
  }, [unsaved]);
  useEffect(() => {
    if (!worn || pressedRef.current !== place) return;
    pressedRef.current = null;
    wornRef.current?.focus();
  }, [worn, place, pressedRef]);
  const change = (send: () => Promise<boolean>) => async () => {
    pressedRef.current = place;
    if (await send()) setAsking(false);
    else pressedRef.current = null;
  };

  if (worn) {
    return (
      <p
        ref={wornRef}
        tabIndex={-1}
        className="mt-2 flex min-h-9 items-center gap-1.5 text-sm font-semibold text-emerald-700 focus:outline-none"
      >
        <Check aria-hidden="true" className="size-4" /> {SHRINE_WORDS.wearing}
      </p>
    );
  }
  if (asking && unsaved) {
    return (
      <div className="mt-1 flex flex-wrap items-center gap-1 whitespace-nowrap">
        <p ref={questionRef} tabIndex={-1} className="w-full text-sm text-slate-600 focus:outline-none">
          {SHRINE_WORDS.replaceQuestion}
        </p>
        <Button size="sm" variant="secondary" busy={busy} onClick={change(onSave)}>
          {SHRINE_WORDS.replace}
        </Button>
        <Button size="sm" variant="quiet" busy={busy} onClick={() => setAsking(false)}>
          {SHRINE_WORDS.keep}
        </Button>
      </div>
    );
  }
  const named = (label: string) => (saved ? `${label}, ${saved}` : undefined);
  return (
    <div className="mt-2 flex gap-1 whitespace-nowrap">
      {saved && (
        <Button size="sm" aria-label={named(SHRINE_WORDS.wear)} busy={busy} onClick={change(onWear)}>
          {SHRINE_WORDS.wear}
        </Button>
      )}
      {unsaved && (
        <Button
          ref={saveRef}
          size="sm"
          variant={saved ? "quiet" : "secondary"}
          className={saved ? "!px-2.5" : ""}
          aria-label={named(SHRINE_WORDS.save)}
          busy={busy}
          onClick={saved ? () => setAsking(true) : change(onSave)}
        >
          {SHRINE_WORDS.save}
        </Button>
      )}
    </div>
  );
}

const ROWS = ["toa", "turaga", "matoran"] as const;

/** Everyone but you: a column for each village as on Home, then the companions. */
function Others({ members }: { members: CompanyMember[] }) {
  return (
    <div className="space-y-3 pb-1 pt-4">
      {ROWS.map((kind) => {
        const row = members.filter((member) => character(member.character).kind === kind);
        return row.length === 0 ? null : (
          <ul key={kind} className="grid grid-cols-6 gap-x-2">
            {row.map(({ character: id, worn }) => {
              const { name, region } = character(id);
              const column = HOME_VILLAGES.findIndex((village) => village.region === region) + 1;
              return (
                <li
                  key={id}
                  className="text-center"
                  // A missing companion leaves no gap.
                  style={kind === "matoran" ? undefined : { gridColumn: column, gridRow: 1 }}
                >
                  <CharacterHead character={id} worn={worn} size="fill" />
                  <span className="mt-1 block text-[0.6875rem] leading-4 text-slate-600">
                    {name}
                    {worn && <span className="sr-only">, {maskName(worn.mask_id)}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        );
      })}
    </div>
  );
}
