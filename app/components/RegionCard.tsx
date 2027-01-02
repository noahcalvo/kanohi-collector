"use client";

import { Check } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { colorToHex } from "../../lib/colors";
import { character } from "../../lib/company/cast";
import type { RegionKey } from "../../lib/exploration/regions";
import type { RegionView, Resident } from "../../lib/exploration/view";
import {
  BACK_TO_ISLAND,
  EXPLORING_NOW,
  SEARCH_LINE,
  WHOLE_ISLAND,
  discoverLine,
  exploreRegion,
  foundHeading,
  pairLine,
} from "../../lib/exploration/words";
import { colorLabel, elementOf, yourMask } from "../../lib/labels";
import { masks as maskDefs } from "../../lib/staticData";
import type { Worn } from "../../lib/types";
import type { ExploringState } from "../hooks/useExploring";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";
import { ColoredMask } from "./ColoredMask";
import { InlineNotice } from "./InlineNotice";
import styles from "./IslandMap.module.css";
import { RegionSign } from "./RegionSign";
import { SheetClose } from "./Sheet";

interface CardActions {
  exploring: ExploringState;
  /** Null is the whole island. */
  onSave: (region: RegionKey | null) => void;
  onClose: () => void;
}

/** A region on the map: who lives there, what exploring does, and what was found in its colors. */
export function RegionCard({ region: seen, ...actions }: { region: RegionView } & CardActions) {
  const { region, residents, lit } = seen;
  const name = region.allies.region;
  const found = residents.reduce<Worn[]>((all, resident) => [...all, ...resident.found], []);
  const foundId = useId();
  return (
    <PlaceCard
      place={region.key}
      title={
        <>
          <RegionSign region={name} />
          {name}
        </>
      }
      explore={exploreRegion(region)}
      {...actions}
    >
      <p className="text-center text-xs text-slate-500">{elementOf(name)}</p>
      <div className="mx-auto mt-4 grid max-w-[17rem] grid-cols-2 gap-2 text-center">
        {residents.map((resident) => (
          <Person key={resident.character} resident={resident} />
        ))}
      </div>
      <p className="mt-3 text-center text-sm text-slate-700 text-pretty">
        {discoverLine(region)} {lit ? pairLine(region) : SEARCH_LINE}
      </p>
      {found.length > 0 && (
        <div data-part="found">
          <p id={foundId} className="mt-3 text-center text-xs font-semibold text-slate-600">
            {foundHeading(region)}
          </p>
          <ul aria-labelledby={foundId} className="mt-1 flex flex-wrap justify-center gap-x-1.5 gap-y-1">
            {found.map((worn) => (
              <li key={worn.mask_id}>
                <ColoredMask
                  maskId={worn.mask_id}
                  color={worn.color}
                  transparent={maskDefs.find((def) => def.mask_id === worn.mask_id)?.transparent}
                  alt={yourMask(worn)}
                  className="size-11"
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </PlaceCard>
  );
}

/** The way back from a region. */
export function WholeIslandCard(actions: CardActions) {
  return (
    <PlaceCard place={null} title={WHOLE_ISLAND.name} explore={BACK_TO_ISLAND} {...actions}>
      <p className="mt-1 text-center text-sm text-slate-700">{WHOLE_ISLAND.line}</p>
    </PlaceCard>
  );
}

/** The choice that counts now, in words and not only in color. */
export function ExploringNow() {
  return (
    <span className="flex items-center gap-1 text-xs font-semibold text-sky-800">
      <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
      {EXPLORING_NOW}
    </span>
  );
}

/** Why a choice wasn't saved. */
export function NotSaved({ exploring, className }: { exploring: ExploringState; className: string }) {
  if (!exploring.error) return null;
  return (
    <div className={className}>
      <InlineNotice
        tone="error"
        message={exploring.error}
        actionLabel="Dismiss"
        onAction={exploring.clearError}
      />
    </div>
  );
}

function Person({ resident: { character: id, worn } }: { resident: Resident }) {
  const { name, color } = character(id);
  return (
    <div>
      <div className="mx-auto w-[5.25rem]">
        <CharacterHead character={id} worn={worn} size="fill" />
      </div>
      <p className="mt-2 text-sm font-semibold">{name}</p>
      <p className="flex items-center justify-center gap-1.5 text-xs text-slate-600">
        <span
          aria-hidden="true"
          className="size-3 rounded-full ring-1 ring-inset ring-slate-900/15"
          style={{ backgroundColor: colorToHex(color!) }}
        />
        {colorLabel(color!)}
      </p>
    </div>
  );
}

/** A card over the lower part of the map, or beside it on a wide screen. */
function PlaceCard({
  place,
  title,
  explore,
  exploring,
  onSave,
  onClose,
  children,
}: CardActions & {
  place: RegionKey | null;
  title: ReactNode;
  /** What the button that goes there says. */
  explore: string;
  children: ReactNode;
}) {
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  useFocusTrap(cardRef, true);
  useEffect(() => cardRef.current?.focus({ preventScroll: true }), []);
  // What counts, not what's shown: the button stays the same while its press is being saved.
  const here = exploring.saved === place;
  const leave = { label: BACK_TO_ISLAND, to: null };
  const action = here ? place && leave : { label: explore, to: place };
  return (
    <div
      ref={cardRef}
      data-part="card"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={`${styles.card} fixed inset-x-2.5 bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 mx-auto max-h-[calc(100dvh-9rem)] max-w-md animate-reveal-fade overflow-y-auto overscroll-contain rounded-3xl bg-gradient-to-b from-sky-50 to-white to-60% p-5 shadow-float [animation-duration:200ms] focus:outline-none`}
    >
      <div className="relative">
        <SheetClose onClose={onClose} />
        <h3
          id={titleId}
          className="flex items-center justify-center gap-1.5 px-12 text-lg font-semibold leading-6"
        >
          {title}
        </h3>
        {children}
        <NotSaved exploring={exploring} className="mt-4" />
        <div className="mt-4 flex flex-col items-center gap-2">
          {here && <ExploringNow />}
          {action && (
            <Button
              variant={action.to ? "primary" : "secondary"}
              busy={exploring.saving}
              onClick={() => onSave(action.to)}
            >
              {action.label}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
