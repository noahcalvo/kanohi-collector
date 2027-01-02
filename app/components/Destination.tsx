import { ChevronRight } from "lucide-react";
import Image from "next/image";
import type { Region } from "../../lib/exploration/regions";
import { EXPLORING, exploringLabel, exploringPlace } from "../../lib/exploration/words";
import { RegionSign } from "./RegionSign";

/** Your location, overlapping the upper right of your reflection. It opens the map. */
export function Destination({
  region,
  onOpen,
}: {
  /** Null when exploring the whole island. */
  region: Region | null;
  /** Gets the button, for focus to come back to. */
  onOpen: (button: HTMLButtonElement) => void;
}) {
  return (
    <button
      type="button"
      aria-label={exploringLabel(region)}
      aria-haspopup="dialog"
      onClick={(event) => onOpen(event.currentTarget)}
      className="press relative left-2 top-1 z-10 -mb-5 inline-flex min-h-12 max-w-full self-end items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-left text-sm font-semibold shadow-soft min-[360px]:-mb-6 min-[390px]:left-4 min-[390px]:top-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
    >
      {region ? (
        <RegionSign region={region.allies.region} className="size-6" />
      ) : (
        <Image src="/story/island.png" alt="" width={24} height={24} unoptimized draggable={false} />
      )}
      <span className="leading-tight">
        <span className="block text-xs font-medium text-slate-500">{EXPLORING}</span>
        {exploringPlace(region)}
      </span>
      <ChevronRight aria-hidden="true" className="size-4 text-slate-500" />
    </button>
  );
}
