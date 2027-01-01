import { ChevronRight } from "lucide-react";
import Image from "next/image";
import type { Region } from "../../lib/exploration/regions";
import { exploringLabel, exploringLine } from "../../lib/exploration/words";
import styles from "./Destination.module.css";

const PICTURE = { width: 28, height: 20 };

/** Where the next pack comes from, under its timer. It opens the map. */
export function Destination({
  region,
  onOpen,
}: {
  /** Null on the whole island, where there's nothing to say. */
  region: Region | null;
  /** Gets the button, for focus to come back to. */
  onOpen: (button: HTMLButtonElement) => void;
}) {
  if (!region) return null;
  const { key } = region;
  return (
    <button
      type="button"
      aria-label={exploringLabel(region)}
      aria-haspopup="dialog"
      onClick={(event) => onOpen(event.currentTarget)}
      className="press mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white/80 py-1.5 pl-3 pr-4 text-sm font-semibold shadow-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
    >
      <span aria-hidden="true" data-part="place" className="relative block w-14 shrink-0 overflow-hidden">
        <Picture name={`${key}-place`} />
        <Picture name={`${key}-place-moves`} className={`absolute inset-0 ${styles[key]}`} />
      </span>
      {exploringLine(region)}
      <ChevronRight aria-hidden="true" className="size-4 text-slate-500" />
    </button>
  );
}

function Picture({ name, className = "" }: { name: string; className?: string }) {
  return (
    <Image
      src={`/map/${name}.png`}
      alt=""
      {...PICTURE}
      unoptimized
      draggable={false}
      className={`block h-auto w-full [image-rendering:pixelated] ${className}`}
    />
  );
}
