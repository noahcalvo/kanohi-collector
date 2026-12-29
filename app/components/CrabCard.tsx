import { CRAB, crabLine, giftFor } from "../../lib/story/chronicleText";
import type { Gift } from "../../lib/types";
import { Button } from "./Button";
import { Crab } from "./Crab";

/** The crab waits here with a pack until the player opens it. */
export function CrabCard({
  gift,
  more,
  opened,
  onOpen,
  busy,
}: {
  gift: Gift;
  /** How many wait after this one. */
  more: number;
  /** How many the player has opened, which decides what the crab does this time. */
  opened: number;
  onOpen: () => void;
  busy: boolean;
}) {
  return (
    <section
      aria-labelledby="crab-line"
      className="card mx-auto flex max-w-xl items-center gap-4 p-4 md:p-5"
    >
      {/* A new pack is a new visit, so it walks in again. */}
      <Crab key={gift.key} size="lg" className="animate-reveal-fade" />
      <div className="min-w-0 flex-1">
        <p id="crab-line" className="text-[15px] leading-relaxed text-slate-800 text-pretty">
          {crabLine(opened)}
        </p>
        <p className="mt-2 text-sm text-slate-600">{giftFor(gift.key)}</p>
        {gift.kind === "region" && <p className="text-sm text-slate-600">{CRAB.region(gift.key)}</p>}
        {gift.kind === "better" && <p className="text-sm text-slate-600">{CRAB.better}</p>}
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
