"use client";

import { useEffect, useId, useRef, useState } from "react";
import { entryTitle } from "../../lib/story/chronicleText";
import { NAMING_DAY } from "../../lib/story/memories";
import { NAMING, limitName, nameCrab, type Naming } from "../../lib/story/naming";
import { useMoments } from "../hooks/useMoments";
import { useSettled } from "../hooks/useSettled";
import { sound } from "../lib/sound/sound";
import { Button } from "./Button";
import { Crab } from "./Crab";
import { Passage } from "./Passage";
import { SceneFrame } from "./SceneFrame";
import { ScenePage, type ScenePlay } from "./ScenePage";

const LABEL = entryTitle(NAMING_DAY);

const TEXT_AT = 1400;
const CONTINUE_AT = 2800;

/** When each line about the name comes. The end and Continue come after the last of them. */
const LINES_AT = [1400, 3200, 5000];
const ENDING_AFTER = 1600;
const CONTINUE_AFTER = 3000;

/** Each with the line that writes "Pewku". */
const NAMED_MOMENT: Record<Naming, number[]> = {
  crossed: [LINES_AT[2]],
  blank: [LINES_AT[1]],
  spelled: [LINES_AT[0]],
};
const NAMED_MOMENT_CALM = [300];

/** Longer than a double click, so its second half can't answer the page that came with the first. */
const SETTLE_MS = 600;

/** A key that's held down, or that belongs to the menu of a Japanese keyboard and the like. */
export function isStray({
  repeat,
  isComposing,
  keyCode,
}: Pick<KeyboardEvent, "repeat" | "isComposing" | "keyCode">): boolean {
  // Safari says it's done composing just before the Enter that ended it, but still marks that 229.
  return repeat || isComposing || keyCode === 229;
}

/**
 * You remember writing down new names, then you give the crab one. It's only ever here: it's
 * never sent or saved, and gone once the scene is over.
 */
export function NamingDay({
  calm,
  more,
  onDone,
  onSkip,
}: {
  /** The player prefers reduced motion. */
  calm: boolean;
  more: boolean;
  onDone: () => void;
  onSkip: () => void;
}) {
  const [part, setPart] = useState<"remembered" | "asking" | "written">("remembered");
  const [typed, setTyped] = useState("");

  if (part === "remembered") {
    return (
      <ScenePage
        label={LABEL}
        continueAt={CONTINUE_AT}
        more={more}
        align="top"
        onDone={() => setPart("asking")}
        onSkip={onSkip}
      >
        {({ fadeAt }) => <Remembered fadeAt={fadeAt} />}
      </ScenePage>
    );
  }
  if (part === "asking") {
    return <Asking typed={typed} onType={setTyped} onWrite={() => setPart("written")} />;
  }
  return <NamingResult typed={limitName(typed)} calm={calm} onDone={onDone} />;
}

function Remembered({ fadeAt }: Pick<ScenePlay, "fadeAt">) {
  const text = fadeAt(TEXT_AT);
  return (
    <>
      <Crab size="lg" inFirstFrame />
      <div className={`mt-5 ${text.className}`} style={text.style}>
        <Passage text={NAMING.remembered} className="max-w-[36ch] text-left text-[17px]" />
        <p className="mt-3 text-sm text-slate-500">{LABEL}</p>
      </div>
    </>
  );
}

function Asking({
  typed,
  onType,
  onWrite,
}: {
  typed: string;
  onType: (typed: string) => void;
  onWrite: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const tonightId = useId();
  const settled = useSettled(SETTLE_MS);

  // Not the field: a phone's keyboard would cover the words before they're read.
  useEffect(() => dialogRef.current?.focus({ preventScroll: true }), []);

  const write = () => {
    if (!settled()) return;
    // Puts a phone's keyboard away.
    fieldRef.current?.blur();
    onWrite();
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isStray(event)) write();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <SceneFrame label={LABEL} dialogRef={dialogRef} describedBy={tonightId} align="top">
      <Crab size="lg" inFirstFrame className="relative" />
      <form
        className="relative mt-5 flex w-full animate-reveal-fade flex-col items-center"
        onSubmit={(event) => {
          event.preventDefault();
          write();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && isStray(event.nativeEvent)) event.preventDefault();
        }}
      >
        <div id={tonightId}>
          <Passage text={NAMING.tonight} className="max-w-[36ch] text-left text-[17px]" />
        </div>
        <label className="mt-6 block w-full max-w-xs text-sm text-slate-600">
          {NAMING.label}
          <input
            ref={fieldRef}
            type="text"
            // From right to left if the name is.
            dir="auto"
            value={typed}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            onCompositionStart={() => {
              composing.current = true;
            }}
            onCompositionEnd={(event) => {
              composing.current = false;
              onType(limitName(event.currentTarget.value));
            }}
            onChange={({ target }) =>
              // Half a word in Japanese has more characters than the whole one.
              onType(composing.current ? target.value : limitName(target.value))
            }
            className="mt-2 block min-h-11 w-full rounded-full border border-slate-200/70 bg-white/80 px-5 py-2 text-center text-[17px] text-slate-900 shadow-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
          />
        </label>
        <Button type="submit" className="mt-7">
          Continue
        </Button>
      </form>
    </SceneFrame>
  );
}

/** A line through every line of text it takes, drawn one after another. */
const CROSSED_OUT =
  "bg-[linear-gradient(currentColor,currentColor)] bg-[length:100%_2px] bg-[position:0_55%] bg-no-repeat";

/** What becomes of the name you typed. */
export function NamingResult({
  typed,
  calm,
  onDone,
}: {
  typed: string;
  calm: boolean;
  onDone: () => void;
}) {
  const lastLineAt = LINES_AT[nameCrab(typed).lines.length - 1];
  return (
    <ScenePage
      label={LABEL}
      continueAt={lastLineAt + CONTINUE_AFTER}
      more={false}
      align="top"
      settleMs={SETTLE_MS}
      onDone={onDone}
      onSkip={onDone}
    >
      {(play) => (
        <Written typed={typed} calm={calm} endingAt={lastLineAt + ENDING_AFTER} {...play} />
      )}
    </ScenePage>
  );
}

function Written({
  typed,
  calm,
  endingAt,
  moving,
  fast,
  fadeAt,
}: ScenePlay & { typed: string; calm: boolean; endingAt: number }) {
  const { how, name, lines } = nameCrab(typed);
  const stopNamed = useRef<() => void>();
  useMoments(moving ? (calm ? NAMED_MOMENT_CALM : NAMED_MOMENT[how]) : null, fast, () => {
    stopNamed.current = sound.play("named");
  });
  // With reduced motion the scene can be over before the notes are.
  useEffect(() => () => stopNamed.current?.(), []);
  // As the line that says so comes. With reduced motion it's simply there.
  const crossing =
    how === "crossed"
      ? `${CROSSED_OUT} ${moving ? "animate-cross-out [animation-delay:var(--at)] motion-reduce:animate-none" : ""}`
      : "";
  return (
    <>
      <Crab size="lg" inFirstFrame />
      <div className="mt-5 max-w-[36ch] space-y-3 text-left text-[17px] leading-relaxed text-slate-800 text-pretty">
        {lines.map((line, i) => {
          const [before, after] = line.split("{name}");
          return (
            <p key={line} {...fadeAt(LINES_AT[i])}>
              {before}
              {after !== undefined && (
                <bdi
                  className={`[overflow-wrap:anywhere] ${crossing}`}
                  style={fadeAt(LINES_AT[2]).style}
                >
                  {name}
                </bdi>
              )}
              {after !== undefined && how === "crossed" && (
                <span className="sr-only"> (crossed out)</span>
              )}
              {after}
            </p>
          );
        })}
        <p {...fadeAt(endingAt)}>{NAMING.ending}</p>
      </div>
    </>
  );
}
