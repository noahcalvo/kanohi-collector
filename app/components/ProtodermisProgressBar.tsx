"use client";

import type { CSSProperties } from "react";
import { protodermisToNextLevel } from "../../lib/clientConstants";
import type { Rarity } from "../../lib/types";

const FILL = "absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-sky-300 to-emerald-300";

/** A mask's level, and how far it is to the next one or that there is none. */
export function ProtodermisProgressBar({
  name,
  level,
  protodermis,
  rarity,
  gain,
  leveledUp = false,
  from = null,
}: {
  name: string;
  level: number;
  protodermis: number;
  rarity: Rarity;
  /** What a pack just gave, shown in place of the running count. Null if nothing. */
  gain?: string | null;
  leveledUp?: boolean;
  /** Where the level stood before: the bar fills from there when it first shows. */
  from?: { level: number; protodermis: number } | null;
}) {
  const percentAt = (atLevel: number, amount: number) => {
    const required = protodermisToNextLevel(atLevel, rarity);
    return required === null ? 100 : Math.min((amount / required) * 100, 100);
  };

  const isMax = protodermisToNextLevel(level, rarity) === null;
  const percent = percentAt(level, protodermis);
  const count = isMax ? null : `${protodermis}/${protodermisToNextLevel(level, rarity)}`;

  const climbs = from !== null && level > from.level;
  const start = from
    ? ({ "--from": `${percentAt(from.level, from.protodermis)}%` } as CSSProperties)
    : undefined;

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-xs text-slate-600">
        <span className="font-semibold">
          {climbs ? (
            <span className="relative inline-block overflow-hidden whitespace-nowrap align-bottom">
              <span
                aria-hidden="true"
                className="absolute left-0 top-0 animate-level-out motion-reduce:hidden"
              >
                Level {from.level}
              </span>
              <span className="inline-block animate-level-in motion-reduce:animate-none">
                Level {level}
                {leveledUp && " · Level up"}
              </span>
            </span>
          ) : (
            <>
              Level {level}
              {leveledUp && " · Level up"}
            </>
          )}
        </span>
        <span className="flex gap-2">
          {gain === undefined ? count : gain}
          {isMax && <span className="font-medium text-emerald-700">MAX</span>}
        </span>
      </div>
      {/* At the last level there is no bar, except the one that just filled to get there. */}
      {(!isMax || climbs) && (
        <div
          role="progressbar"
          aria-label={`${name}: protodermis toward the next level`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(percent)}
          className="relative h-2 overflow-hidden rounded-full bg-slate-200"
        >
          {climbs && !isMax && (
            <div
              className={`${FILL} w-full animate-bar-fill-over motion-reduce:hidden`}
              style={start}
            />
          )}
          <div
            className={
              FILL +
              (!from
                ? " transition-[width] duration-500 ease-out motion-reduce:transition-none"
                : climbs && !isMax
                  ? " animate-bar-refill motion-reduce:animate-none"
                  : " animate-bar-fill motion-reduce:animate-none")
            }
            style={climbs && !isMax ? { width: `${percent}%` } : { ...start, width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}
