"use client";

import { useId, useRef, useState } from "react";
import { FRIENDS } from "../../../lib/friends/words";
import { Button } from "../../components/Button";
import { useAction } from "../../hooks/useAction";
import type { Outcome } from "../../hooks/useFriends";
import { ErrorLine } from "./ErrorLine";
import { FIELD } from "./field";

/** Where a friend's code goes, or the whole link they sent. */
export function CodeField({ onAdd }: { onAdd: (code: string) => Promise<Outcome> }) {
  const [typed, setTyped] = useState("");
  const fieldRef = useRef<HTMLInputElement>(null);
  const { run, busy, error } = useAction();
  const fieldId = useId();

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (!typed.trim()) {
          fieldRef.current?.focus();
          return;
        }
        if (await run(() => onAdd(typed))) setTyped("");
      }}
    >
      <label htmlFor={fieldId} className="text-sm font-semibold text-slate-900">
        {FRIENDS.enterCode}
      </label>
      <div className="mt-2 flex gap-2">
        <input
          ref={fieldRef}
          id={fieldId}
          type="text"
          value={typed}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="done"
          onChange={({ target }) => setTyped(target.value)}
          className={FIELD}
        />
        <Button type="submit" busy={busy} className="shrink-0">
          {FRIENDS.add}
        </Button>
      </div>
      <ErrorLine message={error} />
    </form>
  );
}
