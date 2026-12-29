"use client";

import { useId, useMemo } from "react";
import { isChronicler, unmet } from "../../../lib/company/choices";
import { chronicleDays, nextGoals, type Goal } from "../../../lib/story/chronicle";
import { PAGE, entryText, entryTitle, goalLine } from "../../../lib/story/chronicleText";
import type { MePayload } from "../../../lib/types";
import { Crab } from "../../components/Crab";
import { InlineNotice } from "../../components/InlineNotice";
import { useMe } from "../../hooks/useMe";
import { useTimeZone } from "../../hooks/useTimeZone";
import ChronicleLoading from "../loading";
import { EntryArt } from "./EntryArt";

interface ChronicleClientProps {
  initialMe: MePayload;
  /** The change id that came with the server data, see savedChanges.ts. */
  requestedAfter?: string;
}

/** Everything that has happened, as one long page with the dates in its margin. */
export function ChronicleClient({ initialMe, requestedAfter }: ChronicleClientProps) {
  const { me, outdated, refreshMe, loading, error, clearError } = useMe({
    initialMe,
    requestedAfter,
  });
  const currentMe = me ?? initialMe;
  const timeZone = useTimeZone();
  const view = useMemo(
    () => ({
      company: currentMe.company,
      masks: currentMe.collection,
      unmet: unmet(currentMe.scenes),
    }),
    [currentMe],
  );
  const goals = useMemo(() => nextGoals(view), [view]);
  const days = useMemo(
    () => chronicleDays(currentMe.chronicle, timeZone),
    [currentMe.chronicle, timeZone],
  );

  if (outdated) return <ChronicleLoading />;

  return (
    <>
      <p className="mt-2 text-slate-600">{isChronicler(view) ? PAGE.chronicler : PAGE.intro}</p>

      {error && (
        <div className="mt-6">
          <InlineNotice
            tone="error"
            message={error}
            actionLabel={loading ? "Retrying…" : "Retry"}
            actionDisabled={loading}
            onAction={() => {
              clearError();
              refreshMe();
            }}
          />
        </div>
      )}

      {goals.length > 0 && <NotWrittenYet goals={goals} owned={currentMe} />}

      {days.length === 0 ? (
        <p className="mt-10 text-slate-600">{PAGE.empty}</p>
      ) : (
        <div className="mt-8 space-y-8 md:space-y-10">
          {days.map(({ day, keys }) => (
            <Day
              key={day ?? "before"}
              day={day}
              at={currentMe.chronicle.find(({ key }) => key === keys[0])?.reached_at ?? undefined}
              keys={keys}
              owned={currentMe}
            />
          ))}
        </div>
      )}
    </>
  );
}

function NotWrittenYet({ goals, owned }: { goals: Goal[]; owned: MePayload }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="mt-8">
      <h2 id={headingId} className="text-sm font-semibold text-slate-600">
        {PAGE.next}
      </h2>
      <ul className="mt-3 grid gap-3 md:grid-cols-3">
        {goals.map((goal) => (
          <li
            key={goal.key}
            className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/50 px-4 py-3"
          >
            <div className="w-12 shrink-0 opacity-60 saturate-[.6]">
              <EntryArt entryKey={goal.key} owned={owned} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{entryTitle(goal.key)}</p>
              <p className="text-sm text-slate-600">{goalLine(goal)}</p>
              {goal.gift && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                  <Crab size="xs" />
                  {goal.gift === "better" ? PAGE.better : PAGE.pack}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Day({
  day,
  at,
  keys,
  owned,
}: {
  /** Null for what happened before moments had a date. */
  day: string | null;
  at: string | undefined;
  keys: string[];
  owned: MePayload;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="md:grid md:grid-cols-[10rem_minmax(0,1fr)] md:gap-x-6"
    >
      <div className="pl-6 md:pl-0 md:pt-6 md:text-right">
        <h2
          id={headingId}
          className={
            day
              ? "text-sm font-semibold text-slate-600"
              : "font-voya-nui text-2xl leading-tight text-balance md:text-xl"
          }
        >
          {day ? <time dateTime={at}>{day}</time> : PAGE.before}
        </h2>
        {!day && <p className="mt-1 text-sm text-slate-600 text-balance">{PAGE.beforeNote}</p>}
      </div>
      <ul className="ml-1 border-l-2 border-sky-100 pl-5">
        {keys.map((key) => (
          <li
            key={key}
            className="grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-4 py-4 md:grid-cols-[6.5rem_minmax(0,1fr)]"
          >
            <div className="p-1">
              <EntryArt entryKey={key} owned={owned} />
            </div>
            <div>
              <p className="leading-relaxed text-slate-800 text-pretty">{entryText(key)}</p>
              <p className="mt-1 text-sm text-slate-500">{entryTitle(key)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
