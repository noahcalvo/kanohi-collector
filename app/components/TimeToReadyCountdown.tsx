"use client";

import { useEffect, useRef, useState } from "react";
import { formatCountdown, secondsUntil } from "../../lib/countdown";

/** Wait before asking again when the server itself says there is no time left. */
const ZERO_RETRY_MS = 5000;

interface TimeToReadyCountdownProps {
  seconds: number;
  /** Changes on every server reply, even one with the same `seconds`. */
  syncKey: unknown;
  onReady?: () => void;
}

export function TimeToReadyCountdown({
  seconds,
  syncKey,
  onReady,
}: TimeToReadyCountdownProps) {
  const [remaining, setRemaining] = useState(seconds);
  const zeroRepliesRef = useRef<{ syncKey: unknown; count: number } | null>(
    null,
  );
  const onReadyRef = useRef<TimeToReadyCountdownProps["onReady"]>(onReady);

  useEffect(() => {
    onReadyRef.current = onReady;
  }, [onReady]);

  // Each server reply restarts the countdown from an end time, so a throttled
  // or suspended tab catches up instead of drifting.
  useEffect(() => {
    const previous = zeroRepliesRef.current;
    if (!previous || previous.syncKey !== syncKey) {
      zeroRepliesRef.current = {
        syncKey,
        count: seconds > 0 ? 0 : (previous?.count ?? 0) + 1,
      };
    }
    setRemaining(Math.max(0, seconds));

    if (seconds <= 0) {
      // Retry once. If the next reply is still zero, stop asking.
      if ((zeroRepliesRef.current?.count ?? 0) > 1) return;
      const retry = window.setTimeout(
        () => onReadyRef.current?.(),
        ZERO_RETRY_MS,
      );
      return () => window.clearTimeout(retry);
    }

    const endsAt = Date.now() + seconds * 1000;
    let notified = false;
    const tick = () => {
      const left = secondsUntil(endsAt, Date.now());
      setRemaining(left);
      if (left > 0 || notified) return;
      notified = true;
      window.clearInterval(interval);
      onReadyRef.current?.();
    };
    const interval = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [syncKey, seconds]);

  return (
    <div className="mt-3 space-y-2">
      <div className="text-sm text-slate-600">
        {remaining <= 0 ? (
          <div className="text-sm text-slate-600">Ready now</div>
        ) : (
          <>
            <span
              className="inline-block text-3xl font-bold text-slate-800 pl-4 py-2 font-mono"
              style={{
                minWidth: "15ch",
                textAlign: "center",
                letterSpacing: "0.08em",
              }}
            >
              {formatCountdown(remaining)}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
