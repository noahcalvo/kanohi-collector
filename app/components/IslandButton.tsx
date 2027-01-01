import { ChevronRight } from "lucide-react";
import Image from "next/image";
import { forwardRef } from "react";
import { EXPLORE_ISLAND } from "../../lib/exploration/words";

/** Opens the map of the island, under the villages. */
export const IslandButton = forwardRef<HTMLButtonElement, { onClick: () => void }>(
  function IslandButton({ onClick }, ref) {
    return (
      <div className="flex justify-center">
        <button
          ref={ref}
          type="button"
          aria-haspopup="dialog"
          onClick={onClick}
          className="press flex items-center gap-3 rounded-full bg-white py-2 pl-3 pr-5 font-semibold shadow-float focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
        >
          <Image
            src="/story/island.png"
            alt=""
            width={48}
            height={48}
            unoptimized
            draggable={false}
            className="size-12"
          />
          {EXPLORE_ISLAND}
          <ChevronRight aria-hidden="true" className="size-4 text-slate-500" />
        </button>
      </div>
    );
  },
);
