import type { ReactNode } from "react";
import { CRAB, crabLine, giftFor } from "../../lib/story/chronicleText";
import type { Gift } from "../../lib/types";
import { Button } from "./Button";
import { CrabArrives } from "./CrabArrives";

export interface CrabCardProps {
  gift: Gift;
  /** How many wait after this one. */
  more: number;
  /** How many of its kind the player has opened, which decides what the crab does this time. */
  opened: number;
  onOpen: () => void;
  busy: boolean;
  /** Something else has the whole screen, so the player can't see the card yet. */
  hidden?: boolean;
}

/** The crab waits here with a pack until the player opens it. */
export function CrabCard({ opened, ...props }: CrabCardProps) {
  const { gift } = props;
  return (
    <CrabWaiting {...props} line={crabLine(opened)}>
      <p className="mt-2 text-sm text-slate-600">{giftFor(gift.key)}</p>
      {gift.kind === "region" && <p className="text-sm text-slate-600">{CRAB.region(gift.key)}</p>}
      {gift.kind === "better" && <p className="text-sm text-slate-600">{CRAB.better}</p>}
    </CrabWaiting>
  );
}

/** The crab with any pack: what it does, what's below that, and the button. */
export function CrabWaiting({
  gift,
  line,
  more,
  onOpen,
  busy,
  hidden = false,
  children,
}: Omit<CrabCardProps, "opened"> & { line: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby="crab-line"
      className="card mx-auto flex max-w-xl items-center gap-4 p-4 md:p-5"
    >
      {/* A new pack is a new visit, so it walks in again. */}
      <CrabArrives key={gift.key} pack={gift.key} hidden={hidden} />
      <div className="min-w-0 flex-1">
        <p id="crab-line" className="text-[15px] leading-relaxed text-slate-800 text-pretty">
          {line}
        </p>
        {children}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button size="sm" onClick={onOpen} busy={busy}>
            {CRAB.open}
          </Button>
          {more > 0 && <span className="text-sm text-slate-600">{CRAB.more(more)}</span>}
        </div>
      </div>
    </section>
  );
}
