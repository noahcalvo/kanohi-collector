"use client";

import { protodermisToNextLevel } from "../../lib/clientConstants";
import type { Rarity } from "../../lib/types";

/** A mask's level, and how far it is to the next one or that there is none. */
export function ProtodermisProgressBar({
  name,
  level,
  protodermis,
  rarity,
  gain,
  leveledUp = false,
}: {
  name: string;
  level: number;
  protodermis: number;
  rarity: Rarity;
  /** What a pack just gave, shown in place of the running count. Null if nothing. */
  gain?: string | null;
  leveledUp?: boolean;
}) {
  const required = protodermisToNextLevel(level, rarity);
  const percent = required === null ? 100 : Math.min((protodermis / required) * 100, 100);
  const count = required === null ? null : `${protodermis}/${required}`;

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-xs text-slate-600">
        <span className="font-semibold">
          Level {level}
          {leveledUp && " · Level up"}
        </span>
        <span className="flex gap-2">
          {gain === undefined ? count : gain}
          {required === null && <span className="font-medium text-emerald-700">MAX</span>}
        </span>
      </div>
      {required !== null && (
        <div
          role="progressbar"
          aria-label={`${name}: protodermis toward the next level`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          className="h-2 overflow-hidden rounded-full bg-slate-200"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-300 to-emerald-300 transition-[width] duration-500 ease-out motion-reduce:transition-none"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}
