"use client";

import { useId, useState } from "react";
import { FRIENDS, addAsk } from "../../lib/friends/words";
import type { FriendInvite } from "../../lib/types";
import { ErrorLine } from "../friends/components/ErrorLine";
import { NameField } from "../friends/components/NameField";
import { useAction } from "../hooks/useAction";
import type { Change } from "../hooks/useChange";
import { addFriend, saveFriendName } from "../lib/friendChanges";
import { Button } from "./Button";

/** The question a friend's link asks. Nobody is added before the answer. */
export function AddFriend({
  invite,
  change,
  onDone,
}: {
  invite: FriendInvite;
  change: Change;
  /** After either answer. */
  onDone: () => void;
}) {
  const { code, name } = invite;
  // The field stays until the friend is added too, or an error would go with it.
  const [needsName] = useState(invite.needs_name);
  const { run, busy, error } = useAction();
  const titleId = useId();
  const add = () => addFriend(change, code);

  return (
    <section aria-labelledby={titleId} className="card p-4 md:p-5">
      <h2
        id={titleId}
        className="text-center text-lg font-semibold text-slate-900 [overflow-wrap:anywhere]"
      >
        {addAsk(name)}
      </h2>
      <div className="mt-3">
        {needsName ? (
          <NameField
            saveLabel={FRIENDS.add}
            onSave={async (typed) => {
              const named = await saveFriendName(change, typed);
              return named.saved ? add() : named;
            }}
            onSaved={onDone}
            onNotNow={onDone}
          />
        ) : (
          <>
            <div className="flex justify-center gap-2">
              <Button
                busy={busy}
                onClick={async () => {
                  if (await run(add)) onDone();
                }}
              >
                {FRIENDS.add}
              </Button>
              <Button variant="quiet" busy={busy} onClick={onDone}>
                {FRIENDS.notNow}
              </Button>
            </div>
            <div className="text-center">
              <ErrorLine message={error} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
