"use client";

import { useEffect, useRef } from "react";
import type { Known } from "../../lib/company/choices";
import {
  KEEP_BUTTON,
  KEEP_QUESTION,
  LOOK_BUTTON,
  ONE_FOUND_LINE,
  SWAP_BUTTON,
  lookFacts,
  lookLine,
} from "../../lib/lookCopy";
import type { LookAction, LookMask, PackLook } from "../../lib/types";
import { RARITY_STYLES } from "../lib/rarityStyles";
import { Button } from "./Button";

const TITLE = "text-balance text-xl font-semibold tracking-tight text-slate-900";

/** Under a pack that an Akaku sees into: whose it is, then what's inside and what to do with it. */
export function PackLookWords({
  look,
  by,
  found,
  onLook,
  onChoose,
}: {
  look: PackLook;
  by: Known | null;
  found: number;
  onLook: () => void;
  onChoose: (action: LookAction) => void;
}) {
  const questionRef = useRef<HTMLHeadingElement>(null);
  const foundAll = found >= look.masks.length;

  // The button they may have pressed is gone. Not to the next one: another press would choose.
  useEffect(() => {
    if (foundAll) questionRef.current?.focus({ preventScroll: true });
  }, [foundAll]);

  if (!foundAll) {
    const line = found > 0 ? ONE_FOUND_LINE : lookLine(by);
    return (
      <>
        {line && (
          <h2 key={line} className={`animate-reveal-fade ${TITLE}`}>
            {line}
          </h2>
        )}
        <div className="mt-auto pt-4">
          <Button variant="secondary" size="lg" className="min-w-48" onClick={onLook}>
            {LOOK_BUTTON}
          </Button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex w-full animate-reveal-fade flex-col items-center gap-3">
        <h2 ref={questionRef} tabIndex={-1} className={`focus:outline-none ${TITLE}`}>
          {KEEP_QUESTION}
        </h2>
        <ul className="grid w-full grid-cols-2 gap-3">
          {look.masks.map((mask, i) => (
            // A pack can hold the same mask twice.
            <LookFacts key={i} mask={mask} />
          ))}
        </ul>
      </div>
      <div className="mt-auto flex justify-center gap-3 pt-4">
        <Button size="lg" className="min-w-32" onClick={() => onChoose("keep")}>
          {KEEP_BUTTON}
        </Button>
        <Button variant="secondary" size="lg" className="min-w-32" onClick={() => onChoose("swap")}>
          {SWAP_BUTTON}
        </Button>
      </div>
    </>
  );
}

function LookFacts({ mask }: { mask: LookMask }) {
  const { title, colors } = lookFacts(mask);
  return (
    <li className="flex flex-col items-center gap-1">
      <span
        className={`rounded-full px-3 py-1 text-sm font-semibold ${RARITY_STYLES[mask.rarity].badge}`}
      >
        {title}
      </span>
      {colors && <span className="text-sm text-slate-600">{colors}</span>}
    </li>
  );
}
