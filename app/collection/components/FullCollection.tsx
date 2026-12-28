import { useId, useState } from "react";
import { compareMaskIds } from "../../../lib/maskOrder";
import { CollectionMask } from "../../../lib/types";
import { HeroImage } from "../../components/HeroImage";
import { Chevron } from "./Chevron";

export default function FullCollectionSection({ masks }: { masks: CollectionMask[] }) {
  const [visible, setVisible] = useState(false);
  const contentId = useId();
  // Sort masks by mask_id for consistent display
  const sortedMasks = [...masks].sort((a, b) => compareMaskIds(a.mask_id, b.mask_id));
  return (
    <section className="card">
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-expanded={visible}
        aria-controls={visible ? contentId : undefined}
        className="w-full px-4 py-3 rounded-xl transition-colors flex items-center justify-between text-left hover:bg-white/50 active:bg-white/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
      >
        <span className="text-lg font-semibold text-slate-900">Full collection</span>
        <Chevron open={visible} />
      </button>
      {visible && (
        <div id={contentId} className="mt-4 grid grid-cols-3 md:grid-cols-6 gap-4">
          {sortedMasks.flatMap((m) =>
            (m.unlocked_colors.length
              ? m.unlocked_colors
              : [m.equipped_color]
            ).map((color) => (
              <div
                key={`${m.mask_id}-${color}`}
                className="flex flex-col items-center gap-2"
              >
                <HeroImage
                  maskId={m.mask_id}
                  alt={m.name}
                  size="sm"
                  color={color}
                  transparent={m.transparent}
                />
                <div className="text-[11px] text-slate-600">{m.name}</div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
