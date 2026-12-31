"use client";

import { useId, useMemo } from "react";
import { character } from "../../../lib/company/cast";
import { unmet, type CompanyView } from "../../../lib/company/choices";
import { chronicleDays, nextGoals, type Goal } from "../../../lib/story/chronicle";
import { PAGE, entryText, entryTitle, goalLine } from "../../../lib/story/chronicleText";
import { CROSSING } from "../../../lib/story/ferry";
import { pictureFor } from "../../../lib/story/pictures";
import type { CharacterId, MePayload } from "../../../lib/types";
import { Appointed } from "../../components/Appointed";
import { Crab } from "../../components/Crab";
import { InlineNotice } from "../../components/InlineNotice";
import { Passage } from "../../components/Passage";
import { PlayerEyes } from "../../components/PlayerEyes";
import { RegionSign } from "../../components/RegionSign";
import { useMe } from "../../hooks/useMe";
import { useTimeZone } from "../../hooks/useTimeZone";
import ChronicleLoading from "../loading";
import { EntryArt } from "./EntryArt";
import { StoryPicture } from "./StoryPicture";

interface ChronicleClientProps {
  initialMe: MePayload;
  /** The change id that came with the server data, see savedChanges.ts. */
  requestedAfter?: string;
}

/** Everything that has happened, as one long page with the dates in its margin. */
export function ChronicleClient({ initialMe, requestedAfter }: ChronicleClientProps) {
  const { me: currentMe, outdated, refreshMe, loading, error, clearError } = useMe({
    initialMe,
    requestedAfter,
  });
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
    <PlayerEyes.Provider value={currentMe.eye_color}>
      <p className="mt-2 text-slate-600">{byline(currentMe, view)}</p>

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
    </PlayerEyes.Provider>
  );
}

/** Nobody asks, then Nokama does, and then you turn up. */
function byline({ appointed }: MePayload, { company, unmet: strangers }: CompanyView): string {
  if (appointed) return PAGE.chronicler;
  const knowsNokama =
    company.some(({ character }) => character === "nokama") && !strangers.includes("nokama");
  return knowsNokama ? PAGE.asked : PAGE.intro;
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
          <Written key={key} entryKey={key} owned={owned} />
        ))}
      </ul>
    </section>
  );
}

/** One entry. Its small picture, if it has one, is under the art on a phone and at the end of a wide page. */
function Written({ entryKey, owned }: { entryKey: string; owned: MePayload }) {
  const picture = pictureFor(entryKey);
  const [kind, id] = entryKey.split(":");
  const region = kind === "joined" || kind === "ally" ? character(id as CharacterId).region : null;
  return (
    <li
      className={`grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-4 ${
        picture
          ? "md:grid-cols-[6.5rem_minmax(0,1fr)_4.5rem]"
          : "md:grid-cols-[6.5rem_minmax(0,1fr)]"
      }`}
    >
      <div className={`p-1 ${picture ? "self-end md:self-center" : ""}`}>
        <EntryArt entryKey={entryKey} owned={owned} written />
      </div>
      <div className={picture ? "row-span-2 md:row-span-1" : ""}>
        <Passage text={entryText(entryKey)} />
        {entryKey === CROSSING && owned.appointed === "ferry" && <Appointed />}
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
          {region && <RegionSign region={region} className="h-4 w-4" />}
          {entryTitle(entryKey)}
        </p>
      </div>
      {picture && (
        <div className="col-start-1 self-start justify-self-center md:col-start-3 md:self-center">
          <StoryPicture picture={picture} />
        </div>
      )}
    </li>
  );
}
