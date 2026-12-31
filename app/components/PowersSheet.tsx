"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { character } from "../../lib/company/cast";
import type { CompanyView } from "../../lib/company/choices";
import { listNames } from "../../lib/labels";
import { powerRows, type PowerGiver, type PowerRow } from "../../lib/powers";
import type { BuffType } from "../../lib/types";
import { CharacterHead } from "./CharacterHead";
import { ShapeInTheMist } from "./ShapeInTheMist";
import { Sheet, SheetClose } from "./Sheet";

/** Every power your company gives, added up. Only for reading: masks are changed on Home. */
export function PowersSheet({ view, onClose }: { view: CompanyView; onClose: () => void }) {
  return (
    <Sheet label="Your powers" placement="bottom" onClose={onClose}>
      <div className="relative">
        <SheetClose onClose={onClose} />
        <h2 className="text-xl font-semibold tracking-tight">Your powers</h2>
        <p className="mb-2 mt-0.5 pr-12 text-sm text-slate-600 text-pretty">
          What everyone&apos;s masks give you together.
        </p>
        <PowerList view={view} />
      </div>
    </Sheet>
  );
}

export function PowerList({ view }: { view: CompanyView }) {
  const { given, missing } = powerRows(view);
  const [open, setOpen] = useState<BuffType | null>(null);
  return (
    <>
      <ul className="divide-y divide-slate-100">
        {given.map((row) => (
          <Power
            key={row.power}
            row={row}
            open={row.power === open}
            onToggle={() => setOpen(row.power === open ? null : row.power)}
          />
        ))}
      </ul>
      {missing.length > 0 && (
        <p className="border-t border-slate-100 pt-3 text-xs text-slate-600">
          Nobody gives these yet: {missing.join(", ")}
        </p>
      )}
    </>
  );
}

function Power({ row, open, onToggle }: { row: PowerRow; open: boolean; onToggle: () => void }) {
  const partsId = useId();
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? partsId : undefined}
        onClick={onToggle}
        className="press w-full rounded-2xl py-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
      >
        <span className="flex items-center gap-3">
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-slate-600">{row.name}</span>{" "}
            <span className="block font-semibold leading-6 text-emerald-700">{row.total}</span>{" "}
            <span className="sr-only">from {listNames(row.givers.map(({ who }) => who))}</span>
          </span>
          {/* With many of them, they stand closer together. */}
          <span className="flex max-w-[55%] justify-end pl-1.5">
            {row.givers.map((giver, index) => (
              <span key={index} className="-ml-1.5 min-w-0 last:shrink-0">
                <span className="block w-10">
                  <GiverHead giver={giver} />
                </span>
              </span>
            ))}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`size-4 shrink-0 text-slate-400 transition-transform duration-300 ease-out motion-reduce:transition-none ${
              open ? "rotate-180" : ""
            }`}
          />
        </span>
        <span className="mt-2 flex items-center gap-2">
          <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <span
              className="absolute inset-y-0 left-0 min-w-1.5 animate-bar-fill rounded-full bg-gradient-to-r from-sky-300 to-emerald-300 [animation-delay:200ms] motion-reduce:animate-none"
              style={{ width: `${row.filled * 100}%` }}
            />
          </span>
          {row.atLimit && <span className="text-xs text-slate-600">At its limit</span>}
        </span>
      </button>
      {open && (
        <div id={partsId} className="animate-reveal-fade pb-4 [animation-duration:300ms]">
          <p className="text-xs text-slate-600">{row.meaning}</p>
          <ul className="mt-2 space-y-1.5 rounded-2xl bg-slate-50 p-3">
            {row.givers.map((giver, index) => (
              <li key={index} className="flex items-baseline justify-between gap-3 text-sm">
                <span>
                  <span className="font-semibold">
                    {giver.who === "someone" ? "Someone" : character(giver.who).name}
                  </span>{" "}
                  <span className="text-xs text-slate-600">{giver.detail}</span>
                </span>
                <span className="shrink-0 font-semibold text-emerald-700">{giver.part}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}

function GiverHead({ giver: { who, worn } }: { giver: PowerGiver }) {
  if (who === "someone") return <ShapeInTheMist />;
  return <CharacterHead character={who} worn={worn} size="fill" />;
}
