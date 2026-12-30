"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useMouseScroll } from "../hooks/useMouseScroll";
import { useSeen } from "../hooks/useSeen";
import {
  VILLAGE_HEADS,
  VILLAGE_ROW,
  VILLAGE_ROW_ARROW,
  VILLAGE_ROW_HEADS,
} from "../lib/companyLayout";
import { alongRow, sidesLeft } from "../lib/sideScroll";

/**
 * The heads in a region's box, in one row. The Toa and Turaga fill it. A companion stands
 * after them, and the row scrolls sideways to show them. Without one it's a plain row that
 * gives nothing away.
 */
export function VillageRow({ people, companion }: { people: ReactNode; companion: ReactNode }) {
  if (!companion) return <div className={VILLAGE_HEADS}>{people}</div>;
  return (
    <ScrollingRow>
      {people}
      {companion}
    </ScrollingRow>
  );
}

function ScrollingRow({ children }: { children: ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [sides, setSides] = useState({ before: false, after: true });
  // Whoever has scrolled it once knows, so the arrow holds still from then on.
  const [known, setKnown] = useState(false);
  const seen = useSeen(boxRef);
  const mouse = useMouseScroll(rowRef);

  const onScroll = () => {
    const row = rowRef.current!;
    // Straight onto the row, as this runs on every frame of a swipe.
    row.style.setProperty("--along", String(alongRow(row)));
    const next = sidesLeft(row);
    if (next.before) setKnown(true);
    setSides((now) => (now.before === next.before && now.after === next.after ? now : next));
  };
  const goTo = (left: number) => rowRef.current?.scrollTo({ left });

  return (
    <div ref={boxRef} className={VILLAGE_ROW}>
      <div
        ref={rowRef}
        data-at={!sides.before ? "start" : !sides.after ? "end" : undefined}
        className={VILLAGE_ROW_HEADS}
        onScroll={onScroll}
        {...mouse}
      >
        {children}
      </div>
      {/* Only for a mouse: with a finger it's as easy to swipe back. It never blinks. */}
      <Arrow side="left" shown={sides.before && !sides.after} onClick={() => goTo(0)} />
      <Arrow
        side="right"
        shown={sides.after}
        blinks={seen && !known}
        onClick={() => goTo(rowRef.current!.scrollWidth)}
      />
    </div>
  );
}

/** Next to the heads, never over them. Keys and screen readers go to the heads themselves. */
function Arrow({
  side,
  shown,
  blinks = false,
  onClick,
}: {
  side: "left" | "right";
  shown: boolean;
  blinks?: boolean;
  onClick: () => void;
}) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  const place =
    side === "left"
      ? "left-0 before:-left-1.5 hidden [@media(pointer:fine)]:flex"
      : "right-0 before:-right-1.5 flex";
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      data-side={side}
      // It would take the focus, and then disappear.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`${VILLAGE_ROW_ARROW} ${place} ${shown ? "" : "pointer-events-none opacity-0"}`}
    >
      <Icon className={`size-4 shrink-0 ${blinks ? "animate-soft-blink motion-reduce:animate-none" : ""}`} />
    </button>
  );
}
