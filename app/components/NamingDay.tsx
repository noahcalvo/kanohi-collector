"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { entryTitle } from "../../lib/story/chronicleText";
import { NAMING_DAY } from "../../lib/story/memories";
import { NAMING, limitName, nameCrab } from "../../lib/story/naming";
import { useMoments } from "../hooks/useMoments";
import { useSettled } from "../hooks/useSettled";
import { useTyping } from "../hooks/useTyping";
import { sound } from "../lib/sound/sound";
import { lettersOfEach, whenTyped, wholeLetters } from "../lib/typing";
import { Button } from "./Button";
import { Crab } from "./Crab";
import { Passage } from "./Passage";
import { RememberedWords, WORDS_AT, continueAfterWords, lastTyped } from "./RememberedWords";
import { SceneFrame } from "./SceneFrame";
import { ScenePage, type ScenePlay } from "./ScenePage";
import { TypedText } from "./TypedText";

const LABEL = entryTitle(NAMING_DAY);

const CONTINUE_AFTER = 1400;

/** The words that cross out what you typed. */
const CROSSES_OUT = "You cross it out";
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
        continueAt={continueAfterWords(NAMING.remembered)}
        more={more}
        align="top"
        onDone={() => setPart("asking")}
        onSkip={onSkip}
      >
        {(play) => (
          <>
            <Crab size="lg" inFirstFrame />
            <RememberedWords text={NAMING.remembered} title={LABEL} calm={calm} {...play} />
          </>
        )}
      </ScenePage>
    );
  }
  if (part === "asking") {
    return <Asking typed={typed} onType={setTyped} onWrite={() => setPart("written")} />;
  }
  return <NamingResult typed={limitName(typed)} calm={calm} onDone={onDone} />;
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
  const told = useMemo(() => tellNaming(typed), [typed]);
  return (
    <ScenePage
      label={LABEL}
      continueAt={lastTyped(told.text, WORDS_AT) + CONTINUE_AFTER}
      more={false}
      align="top"
      settleMs={SETTLE_MS}
      onDone={onDone}
      onSkip={onDone}
    >
      {(play) => <Written told={told} calm={calm} {...play} />}
    </ScenePage>
  );
}

/** Everything the last page says, the text that sets its pace, and when the name in it is crossed out or "Pewku" is there. */
function tellNaming(typed: string) {
  const { how, name, lines } = nameCrab(typed);
  // Split, as a name may hold signs that `replace` reads as its own.
  const withName = (written: string) =>
    [...lines, NAMING.ending].map((line) => line.split("{name}").join(written));
  // Only for the pace: a name is one word, so nothing in it is the end of a sentence.
  const pace = name.replace(/[^a-z0-9]/gi, "-");
  const text = withName(pace).join("\n");
  return {
    how,
    name,
    paragraphs: withName(name),
    text,
    nameFrom: lines[0].indexOf("{name}"),
    crossedAt: how === "crossed" ? whenTyped(text, CROSSES_OUT, WORDS_AT) : 0,
    namedAt: whenTyped(text, how === "spelled" ? pace : "Pewku", WORDS_AT),
  };
}

function Written({
  told,
  calm,
  moving,
  fast,
  fadeAt,
}: ScenePlay & { told: ReturnType<typeof tellNaming>; calm: boolean }) {
  const { how, name, paragraphs, text, nameFrom, crossedAt, namedAt } = told;
  const count = useTyping(text, {
    typing: moving && !calm,
    fast,
    startMs: WORDS_AT,
    voice: "island",
  });
  const { counts } = lettersOfEach(paragraphs, count);

  const stopNamed = useRef<() => void>();
  const namedMoment = useMemo(() => (calm ? NAMED_MOMENT_CALM : [namedAt]), [calm, namedAt]);
  useMoments(moving ? namedMoment : null, fast, () => {
    stopNamed.current = sound.play("named");
  });
  // With reduced motion the scene can be over before the notes are.
  useEffect(() => () => stopNamed.current?.(), []);
  // As the words say so. With reduced motion it's simply there.
  const crossing =
    how === "crossed"
      ? `${CROSSED_OUT} ${moving ? "animate-cross-out [animation-delay:var(--at)] motion-reduce:animate-none" : ""}`
      : "";
  const nameTo = nameFrom + name.length;
  return (
    <>
      <Crab size="lg" inFirstFrame />
      <div
        className={`mt-5 max-w-[36ch] space-y-3 text-left text-[17px] leading-relaxed text-slate-800 text-pretty ${fadeAt(0).className}`}
        style={fadeAt(0).style}
      >
        {paragraphs.map((paragraph, i) => {
          if (i > 0 || nameFrom < 0) {
            return (
              <p key={paragraph}>
                <TypedText text={paragraph} count={counts[i]} />
              </p>
            );
          }
          return (
            <p key={paragraph}>
              <TypedText text={paragraph.slice(0, nameFrom)} count={counts[0]} />
              <bdi
                className={`[overflow-wrap:anywhere] ${crossing}`}
                style={fadeAt(crossedAt).style}
              >
                <TypedText text={name} count={wholeLetters(name, counts[0] - nameFrom)} />
              </bdi>
              {how === "crossed" && <span className="sr-only"> (crossed out)</span>}
              <TypedText text={paragraph.slice(nameTo)} count={Math.max(0, counts[0] - nameTo)} />
            </p>
          );
        })}
      </div>
    </>
  );
}
