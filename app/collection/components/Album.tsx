import { useMemo } from "react";
import { buildAlbum } from "../../../lib/album";
import { colorToHex } from "../../../lib/colors";
import { RARITY_LABELS, colorLabel } from "../../../lib/labels";
import { selectableColors } from "../../../lib/maskColors";
import type { CollectionMask, Mask } from "../../../lib/types";
import { ColoredMask, maskShapeStyle } from "../../components/ColoredMask";
import { useMaskReady } from "../../hooks/useMaskReady";
import { RARITY_STYLES } from "../../lib/rarityStyles";

const ART_SIZE = "aspect-square w-full max-w-[5rem]";

function FoundSlot({ mask }: { mask: CollectionMask }) {
  const maskReady = useMaskReady(mask.mask_id, mask.equipped_color);
  // Every mask can be gray, so only the colours that had to be unlocked get a dot.
  const colors = selectableColors(mask).filter((color) => color !== "standard");
  return (
    <>
      <div className={`${ART_SIZE} ${maskReady ? "drop-shadow-art" : ""}`}>
        <ColoredMask
          maskId={mask.mask_id}
          color={mask.equipped_color}
          transparent={mask.transparent}
          alt=""
          className="h-full w-full"
        />
      </div>
      <div className="w-full text-sm font-medium text-slate-900 [overflow-wrap:anywhere]">
        {mask.name}
      </div>
      {colors.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1">
          <span className="sr-only">Colors: {colors.map(colorLabel).join(", ")}</span>
          {colors.map((color) => (
            <span
              key={color}
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full ring-1 ring-slate-400"
              style={{ backgroundColor: colorToHex(color) }}
            />
          ))}
        </div>
      )}
    </>
  );
}

// Shows the mask's shape only: nothing here may say which mask it is.
function MissingSlot({ maskId }: { maskId: string }) {
  return (
    <>
      <div
        role="img"
        aria-label="Not found yet"
        className={`${ART_SIZE} bg-slate-200`}
        style={maskShapeStyle(maskId)}
      />
      <div aria-hidden="true" className="text-xs text-slate-500">
        Not found yet
      </div>
    </>
  );
}

export function Album({
  allMasks,
  collection,
}: {
  allMasks: Mask[];
  collection: CollectionMask[];
}) {
  const pages = useMemo(() => buildAlbum(allMasks, collection), [allMasks, collection]);
  const found = pages.reduce((sum, page) => sum + page.owned, 0);
  const total = pages.reduce((sum, page) => sum + page.slots.length, 0);

  return (
    <section className="card">
      <div className="text-center">
        <h2 className="text-lg font-semibold text-slate-900">Album</h2>
        <p className="mt-1 text-sm text-slate-600">
          {found} of {total} masks found
        </p>
      </div>

      {pages.map((page) => (
        <div key={page.rarity} className="mt-10">
          <h3 className="flex items-center justify-center gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${RARITY_STYLES[page.rarity].badge}`}
            >
              {RARITY_LABELS[page.rarity]}
            </span>
            <span className="text-sm text-slate-500">
              {page.owned} of {page.slots.length}
            </span>
          </h3>
          {/* Three or six to a row, like a grid, but a short row sits centred. */}
          <ul className="mt-6 flex flex-wrap justify-center gap-x-3 gap-y-8">
            {page.slots.map((slot) => (
              <li
                key={slot.maskId}
                className="flex w-[calc((100%-1.5rem)/3)] min-w-0 flex-col items-center gap-2 text-center md:w-[calc((100%-3.75rem)/6)]"
              >
                {slot.mask ? <FoundSlot mask={slot.mask} /> : <MissingSlot maskId={slot.maskId} />}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
