import type { CSSProperties } from "react";
import { favoriteOf, type Favorites } from "../../lib/favorites";
import { displayColor } from "../../lib/portraits";
import { masks as maskDefs } from "../../lib/staticData";
import type { CollectionMask, Rarity } from "../../lib/types";
import { ColoredMask } from "./ColoredMask";
import { FavoriteHeart } from "./FavoriteHeart";

/** From the first mask that's set down to the second, and so on. */
const EACH_MS = 190;
const FIRST_AT = 500;
const ON_EACH = 6;
const setDownAt = (place: number) => FIRST_AT + place * EACH_MS;

/** When each of the twelve touches the wood, in the order they're set down. */
export const LANDINGS = Array.from({ length: 2 * ON_EACH }, (_, place) => setDownAt(place) + 260);
/** The last one stands there, and the shelf celebrates. */
export const SHELF_FULL_MS = setDownAt(2 * ON_EACH - 1) + 650;
/** From one mask to the next, as the wave runs along. */
const WAVE_MS = 60;

const SET_DOWN =
  "animate-[set-down_460ms_cubic-bezier(.2,.7,.3,1)_both] [animation-delay:var(--at)]";
const HOP = "animate-[shelf-hop_420ms_ease-out_both] [animation-delay:var(--hop-at)]";
const LIGHT = "animate-[shelf-light_1500ms_ease-in-out_both]";

const at = (ms: number, name = "--at") => ({ [name]: `${ms}ms` }) as CSSProperties;

interface ShelfProps {
  masks: CollectionMask[];
  /** They're set down one after another. Otherwise they stand there. */
  filling: boolean;
  /** The player prefers reduced motion. */
  calm: boolean;
  /** Their pictures have loaded. Safari cuts a shadow off in a square if it comes before that. */
  loaded?: boolean;
  picked?: Favorites;
  /** Makes each mask a button. */
  onPick?: (mask: CollectionMask) => void;
}

/** The whole collection: the Great Masks above, the Noble Masks below. Vahi isn't on them. */
export function Shelves(props: ShelfProps) {
  return (
    <div className="mt-[4dvh] w-full max-w-xl space-y-6">
      <Shelf name="Great Masks" rarity="RARE" from={ON_EACH} {...props} />
      <Shelf name="Noble Masks" rarity="COMMON" from={0} {...props} />
    </div>
  );
}

function Shelf({
  name,
  rarity,
  from,
  masks,
  filling,
  calm,
  loaded = true,
  picked,
  onPick,
}: ShelfProps & {
  name: string;
  rarity: Rarity;
  /** How many are set down before its first one. */
  from: number;
}) {
  const moves = filling && !calm;
  const onShelf = maskDefs
    .filter(({ base_rarity }) => base_rarity === rarity)
    .map(({ mask_id }) => masks.find((mask) => mask.mask_id === mask_id))
    .filter((mask): mask is CollectionMask => mask !== undefined);

  const picture = (mask: CollectionMask) => (
    // Nothing inside the shadow is animated, see Shadows in docs/UI.md.
    <span className={`block transform-gpu ${loaded ? "drop-shadow-art" : ""}`}>
      <ColoredMask
        maskId={mask.mask_id}
        color={displayColor(mask)}
        transparent={mask.transparent}
        alt=""
        priority
        decoding="sync"
        className="aspect-square w-full"
      />
    </span>
  );

  return (
    <div
      role={onPick ? "group" : undefined}
      aria-label={onPick ? name : undefined}
      className="relative w-full"
    >
      <div className="relative z-10 grid grid-cols-6 px-1">
        {onShelf.map((mask, i) => {
          if (!onPick) {
            return (
              <div
                key={mask.mask_id}
                className={`px-0.5 ${moves ? SET_DOWN : ""}`}
                style={moves ? at(setDownAt(from + i)) : undefined}
              >
                <div
                  className={moves ? HOP : ""}
                  style={moves ? at(SHELF_FULL_MS + i * WAVE_MS, "--hop-at") : undefined}
                >
                  {picture(mask)}
                </div>
              </div>
            );
          }
          const isPicked = picked ? favoriteOf(picked, rarity) === mask.mask_id : false;
          return (
            <button
              key={mask.mask_id}
              type="button"
              aria-label={mask.name}
              aria-pressed={isPicked}
              onClick={() => onPick(mask)}
              className={`relative rounded-2xl px-0.5 transition duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 motion-reduce:transition-none ${
                isPicked
                  ? "-translate-y-2 scale-110 motion-reduce:transform-none"
                  : "hover:-translate-y-0.5 motion-reduce:transform-none"
              }`}
            >
              {picture(mask)}
              {isPicked && (
                <FavoriteHeart className="absolute -left-1 -top-1 w-6 animate-reveal-fade drop-shadow-sm [animation-duration:250ms]" />
              )}
            </button>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        className="relative -mt-1.5 h-2.5 overflow-hidden rounded-full bg-gradient-to-b from-[#f3e6cb] to-[#d9c49a] shadow-soft"
      >
        {moves && (
          <div
            className={`absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent [animation-delay:var(--at)] ${LIGHT}`}
            style={at(SHELF_FULL_MS)}
          />
        )}
      </div>
    </div>
  );
}
