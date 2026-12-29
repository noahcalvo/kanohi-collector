import { CALL_LOST_LINE, CALL_TIME, againLine, callLine } from "../../lib/packCopy";
import type { TimeCalls } from "../../lib/types";
import { Button } from "./Button";
import { TimeToReadyCountdown } from "./TimeToReadyCountdown";

/** What Vahi adds to Home while you wear it: a pack that opens at once, or when to ask again. */
export function TimeCall({
  calls,
  lost,
  busy,
  syncKey,
  onReady,
  onCall,
}: {
  /** Null while you aren't wearing it. */
  calls: TimeCalls | null;
  /** A pack was called and may be open, but its answer never came. */
  lost: boolean;
  busy: boolean;
  syncKey: unknown;
  /** A use may have returned. */
  onReady: () => void;
  onCall: () => void;
}) {
  if (!lost && !calls) return null;
  if (!lost && calls?.left === 0) {
    return (
      <div className="mt-1">
        <TimeToReadyCountdown
          seconds={calls.next_in_seconds ?? 0}
          syncKey={syncKey}
          line={againLine}
          onReady={onReady}
        />
      </div>
    );
  }
  return (
    <div className="mt-4 flex flex-col items-center gap-2">
      <Button variant="secondary" onClick={onCall} busy={busy}>
        {CALL_TIME}
      </Button>
      <p className="text-sm text-slate-600">{lost ? CALL_LOST_LINE : callLine(calls!.left)}</p>
    </div>
  );
}
