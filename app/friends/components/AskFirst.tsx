"use client";

import { useEffect, useRef, useState } from "react";
import { FRIENDS } from "../../../lib/friends/words";
import { Button } from "../../components/Button";
import { useAction } from "../../hooks/useAction";
import type { Outcome } from "../../hooks/useFriends";
import { ErrorLine } from "./ErrorLine";

/** A quiet button that asks before it does something, in its own place. */
export function AskFirst({
  label,
  question,
  onYes,
}: {
  label: string;
  question: string;
  onYes: () => Promise<Outcome>;
}) {
  const [asking, setAsking] = useState(false);
  const { run, busy, error } = useAction();
  const askRef = useRef<HTMLButtonElement>(null);
  const questionRef = useRef<HTMLParagraphElement>(null);

  // The button that was pressed is gone, and focus with it.
  const wasAsking = useRef(false);
  useEffect(() => {
    if (asking !== wasAsking.current) (asking ? questionRef : askRef).current?.focus();
    wasAsking.current = asking;
  }, [asking]);

  if (!asking) {
    return (
      <Button ref={askRef} variant="quiet" size="sm" onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  }
  return (
    <div className="w-full text-center">
      <p ref={questionRef} tabIndex={-1} className="text-sm text-slate-700 focus:outline-none [overflow-wrap:anywhere]">
        {question}
      </p>
      <div className="mt-2 flex justify-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          busy={busy}
          onClick={async () => {
            if (await run(onYes)) setAsking(false);
          }}
        >
          {label}
        </Button>
        <Button variant="quiet" size="sm" busy={busy} onClick={() => setAsking(false)}>
          {FRIENDS.notNow}
        </Button>
      </div>
      <ErrorLine message={error} />
    </div>
  );
}
