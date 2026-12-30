"use client";

import { useId, useRef, useState } from "react";
import { FRIENDS } from "../../../lib/friends/words";
import { limitName } from "../../../lib/story/naming";
import { Button } from "../../components/Button";
import { useAction } from "../../hooks/useAction";
import type { Outcome } from "../../hooks/useFriends";
import { ErrorLine } from "./ErrorLine";
import { FIELD } from "./field";

/** Where you say what friends should call you. */
export function NameField({
  name = "",
  autoFocus = false,
  onSave,
  onSaved,
}: {
  name?: string;
  autoFocus?: boolean;
  onSave: (name: string) => Promise<Outcome>;
  onSaved?: () => void;
}) {
  const [typed, setTyped] = useState(name);
  const composing = useRef(false);
  const { run, busy, error } = useAction();
  const fieldId = useId();
  const hintId = useId();

  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (await run(() => onSave(typed))) onSaved?.();
      }}
    >
      <label htmlFor={fieldId} className="text-sm font-semibold text-slate-900">
        {FRIENDS.nameAsk}
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id={fieldId}
          type="text"
          // From right to left if the name is.
          dir="auto"
          value={typed}
          autoFocus={autoFocus}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-describedby={hintId}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            setTyped(limitName(event.currentTarget.value));
          }}
          onChange={({ target }) =>
            // Half a word in Japanese has more characters than the whole one.
            setTyped(composing.current ? target.value : limitName(target.value))
          }
          className={FIELD}
        />
        <Button type="submit" busy={busy} className="shrink-0">
          {FRIENDS.saveName}
        </Button>
      </div>
      <p id={hintId} className="mt-2 text-sm text-slate-600 text-pretty">
        {FRIENDS.nameHint}
      </p>
      <ErrorLine message={error} />
    </form>
  );
}
