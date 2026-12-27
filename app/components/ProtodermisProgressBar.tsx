"use client";

import { LEVEL_BASE } from "../../lib/clientConstants";
import { protodermisGain } from "../../lib/revealCopy";
import type { DrawResultItem } from "../../lib/types";

/** A mask's level and protodermis once the whole pack has been counted. */
export function ProtodermisProgressBar({ item }: { item: DrawResultItem }) {
  const level = item.final_level_after;
  const required = LEVEL_BASE * level;
  const percent =
    required > 0 ? Math.min((item.final_essence_remaining / required) * 100, 100) : 0;

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-xs text-slate-600">
        <span className="font-semibold">
          Level {level}
          {level > item.level_before && " · Level up"}
        </span>
        <span>{protodermisGain(item)}</span>
      </div>
      <div
        role="progressbar"
        aria-label={`${item.name}: protodermis toward the next level`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="h-2 overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-300 to-emerald-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
