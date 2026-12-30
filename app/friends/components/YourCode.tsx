"use client";

import { Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FRIENDS } from "../../../lib/friends/words";
import { Button } from "../../components/Button";
import type { Outcome } from "../../hooks/useFriends";
import { AskFirst } from "./AskFirst";
import { NameField } from "./NameField";

/** Your own code and name, which friends get to see. */
export function YourCode({
  code,
  name,
  onSaveName,
  onChangeCode,
}: {
  code: string;
  name: string;
  onSaveName: (name: string) => Promise<Outcome>;
  onChangeCode: () => Promise<Outcome>;
}) {
  const [editing, setEditing] = useState(false);
  const editRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  // The field takes focus with it when it goes.
  useEffect(() => {
    if (!editing && wasEditing.current) editRef.current?.focus();
    wasEditing.current = editing;
  }, [editing]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div>
          <p className="text-sm text-slate-600">{FRIENDS.yourCode}</p>
          <p className="select-all text-xl font-semibold tracking-wider">{code}</p>
        </div>
        {/* A new code is another link. */}
        <ShareCode key={code} code={code} />
      </div>
      {editing ? (
        <NameField name={name} autoFocus onSave={onSaveName} onSaved={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <p className="text-sm text-slate-600">{FRIENDS.yourName}</p>
            <div className="flex items-center gap-1">
              <bdi className="min-w-0 font-semibold [overflow-wrap:anywhere]">{name}</bdi>
              <button
                ref={editRef}
                type="button"
                aria-label={FRIENDS.editName}
                onClick={() => setEditing(true)}
                className="-my-2 flex size-11 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors ease-out hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
              >
                <Pencil aria-hidden="true" size={16} />
              </button>
            </div>
          </div>
          <AskFirst
            label={FRIENDS.changeCode}
            question={FRIENDS.changeCodeAsk}
            onYes={onChangeCode}
          />
        </div>
      )}
    </div>
  );
}

/** Opens the phone's share menu with a link, or copies it where there's none. */
function ShareCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  // Shown if it can't be copied, to be selected by hand.
  const [link, setLink] = useState<string | null>(null);

  const share = async () => {
    const url = `${window.location.origin}/friends?code=${code}`;
    setCopied(false);
    if (navigator.share) {
      try {
        await navigator.share({ url });
        return;
      } catch (err) {
        // They closed the menu.
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setLink(url);
    }
  };

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3">
      <p role="status" className="min-w-0 text-sm text-slate-600">
        {copied && FRIENDS.copied}
        {link && !copied && <span className="select-all [overflow-wrap:anywhere]">{link}</span>}
      </p>
      <Button variant="secondary" size="sm" onClick={share}>
        {FRIENDS.share}
      </Button>
    </div>
  );
}
