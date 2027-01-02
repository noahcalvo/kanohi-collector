"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { brightenHex, colorToHex } from "../../lib/colors";
import type { CompanyView } from "../../lib/company/choices";
import {
  LITTLE_SHOP,
  NO_FAVORITES,
  favoriteIds,
  someoneSearches,
  togglePick,
  type Favorites,
} from "../../lib/favorites";
import { displayColor } from "../../lib/portraits";
import { entryTitle } from "../../lib/story/chronicleText";
import { SHOP, notForSale, nowFavorites, whoWears } from "../../lib/story/littleShop";
import type { CharacterId, CollectionMask } from "../../lib/types";
import type { FavoritesState } from "../hooks/useFavorites";
import { useMoments } from "../hooks/useMoments";
import { useSettled } from "../hooks/useSettled";
import type { WearHandler, Wearing } from "../hooks/useWear";
import { maskImageUrl, preloadImages } from "../lib/preloadImages";
import { sound } from "../lib/sound/sound";
import { Button } from "./Button";
import { ColoredMask } from "./ColoredMask";
import { FavoriteHeart } from "./FavoriteHeart";
import { InlineNotice } from "./InlineNotice";
import { MemoryScene } from "./MemoryScene";
import { Burst } from "./RevealEffects";
import { SceneFrame } from "./SceneFrame";
import { ScenePage, type ScenePlay } from "./ScenePage";
import { LANDINGS, SHELF_FULL_MS, Shelves } from "./Shelf";
import { WearMaskButton } from "./WhoWearsIt";

const LABEL = entryTitle(LITTLE_SHOP);

const TITLE_AT = SHELF_FULL_MS + 100;
const LINE_AT = SHELF_FULL_MS + 1100;
const CONTINUE_AT = SHELF_FULL_MS + 2300;
/** Each mask as it lands, then the full shelf. With reduced motion only that. */
const SHELF_MOMENTS = [...LANDINGS, SHELF_FULL_MS];
const SHELF_MOMENTS_CALM = [300];

const PIXELS = 60;
const PIXEL_COLORS = ["orange", "blue", "lime", "red"].map((color) =>
  brightenHex(colorToHex(color), 0.75),
);

/** Longer than a double click, so its second half can't answer the page that came with the first. */
const SETTLE_MS = 600;
/** Only to stop waiting for a picture that never comes. */
const PICTURES_MS = 30_000;

/** The Kaukau and the Ruru, which look for favorites. */
const SEARCHERS = ["2", "11"];

/** What the scene needs to know of the player, and to change. */
export interface Shop {
  masks: CollectionMask[];
  view: CompanyView;
  onWear: WearHandler;
  wearing: Wearing;
  wearError: string | null;
  favorites: FavoritesState;
}

/**
 * You dream of a shop, and it's your own shelf: every Great and Noble Mask, together for the
 * first time. Then you say which ones you'd never sell.
 */
export function LittleShop({
  calm,
  more,
  onDone,
  onSkip,
  ...shop
}: Shop & {
  /** The player prefers reduced motion. */
  calm: boolean;
  more: boolean;
  onDone: () => void;
  onSkip: () => void;
}) {
  const [part, setPart] = useState<"remembered" | "filling" | "choosing" | "kept">("remembered");
  const [picked, setPicked] = useState(NO_FAVORITES);
  const loaded = usePictures(shop.masks);

  if (part === "remembered") {
    return (
      <MemoryScene
        sceneKey={LITTLE_SHOP}
        calm={calm}
        more={more}
        onDone={() => setPart("filling")}
        onSkip={onSkip}
      />
    );
  }
  if (part === "filling") {
    return (
      <FullShelf
        masks={shop.masks}
        calm={calm}
        loaded={loaded}
        onDone={() => setPart("choosing")}
      />
    );
  }
  if (part === "choosing") {
    return (
      <Choosing
        masks={shop.masks}
        calm={calm}
        loaded={loaded}
        picked={picked}
        onPick={(mask) => setPicked((before) => togglePick(before, mask))}
        favorites={shop.favorites}
        onKept={() => setPart("kept")}
        onLater={onDone}
      />
    );
  }
  return <Kept {...shop} loaded={loaded} kept={picked} onDone={onDone} />;
}

/** Loads every mask in its color while the words are typed. True once they're there. */
function usePictures(masks: CollectionMask[]): boolean {
  const [loaded, setLoaded] = useState(false);
  const urls = masks.map((mask) => maskImageUrl(mask.mask_id, displayColor(mask))).join(" ");
  useEffect(() => {
    let gone = false;
    void preloadImages(urls.split(" "), { timeoutMs: PICTURES_MS }).then(() => {
      if (!gone) setLoaded(true);
    });
    return () => {
      gone = true;
    };
  }, [urls]);
  return loaded;
}

/** The masks are set down on the shelf one after another, and then it's full. */
export function FullShelf({
  masks,
  calm,
  loaded,
  onDone,
}: {
  masks: CollectionMask[];
  calm: boolean;
  loaded: boolean;
  onDone: () => void;
}) {
  return (
    <ScenePage
      label={LABEL}
      continueAt={CONTINUE_AT}
      more={false}
      align="top"
      settleMs={SETTLE_MS}
      onDone={onDone}
      onSkip={onDone}
    >
      {(play) => <Filling masks={masks} calm={calm} loaded={loaded} {...play} />}
    </ScenePage>
  );
}

function Filling({
  masks,
  calm,
  loaded,
  moving,
  fast,
  fadeAt,
}: ScenePlay & { masks: CollectionMask[]; calm: boolean; loaded: boolean }) {
  const moments = calm ? SHELF_MOMENTS_CALM : SHELF_MOMENTS;
  const heard = useRef(0);
  useMoments(moving ? moments : null, fast, (count) => {
    for (; heard.current < count; heard.current += 1) {
      if (heard.current === moments.length - 1) sound.play("fullShelf");
      else sound.play("shelved", { progress: heard.current / (LANDINGS.length - 1) });
    }
  });
  const [title, line] = [fadeAt(TITLE_AT), fadeAt(LINE_AT)];
  return (
    <>
      <div className="relative isolate w-full max-w-xl">
        {moving && !calm && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <Burst count={PIXELS} colors={PIXEL_COLORS} delayMs={SHELF_FULL_MS} />
          </div>
        )}
        <Shelves masks={masks} filling={moving} calm={calm} loaded={loaded} />
      </div>
      <h2
        className={`mt-9 max-w-xl font-voya-nui text-2xl leading-tight text-balance sm:text-4xl ${title.className}`}
        style={title.style}
      >
        {SHOP.full.title}
      </h2>
      <p
        className={`mt-3 max-w-[34ch] text-[17px] leading-relaxed text-slate-800 text-balance ${line.className}`}
        style={line.style}
      >
        {SHOP.full.line}
      </p>
    </>
  );
}

const namesOf = (favorites: Favorites, masks: CollectionMask[]) =>
  masksOf(favorites, masks).map(({ name }) => name);
const masksOf = (favorites: Favorites, masks: CollectionMask[]) =>
  favoriteIds(favorites)
    .map((id) => masks.find(({ mask_id }) => mask_id === id))
    .filter((mask): mask is CollectionMask => mask !== undefined);

/** The shelf stays where it is, and now its masks can be picked. */
export function Choosing({
  masks,
  calm,
  loaded,
  picked,
  onPick,
  favorites: { save, saving, error, clearError },
  onKept,
  onLater,
}: {
  masks: CollectionMask[];
  calm: boolean;
  loaded: boolean;
  picked: Favorites;
  onPick: (mask: CollectionMask) => void;
  favorites: Pick<FavoritesState, "save" | "saving" | "error" | "clearError">;
  onKept: () => void;
  onLater: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const askId = useId();
  const settled = useSettled(SETTLE_MS);
  useEffect(() => dialogRef.current?.focus({ preventScroll: true }), []);

  const names = namesOf(picked, masks);
  const pick = (mask: CollectionMask) => {
    if (!settled() || saving) return;
    clearError();
    onPick(mask);
  };
  const keep = async () => {
    // A shelf without a pick is left out, so nothing kept in another tab is lost.
    const change: Partial<Favorites> = {
      ...(picked.common && { common: picked.common }),
      ...(picked.rare && { rare: picked.rare }),
    };
    if (!(await save(change))) return;
    sound.play("named");
    onKept();
  };

  return (
    <SceneFrame label={LABEL} dialogRef={dialogRef} describedBy={askId} align="top">
      <div className="relative flex w-full flex-col items-center">
        <Shelves
          masks={masks}
          filling={false}
          calm={calm}
          loaded={loaded}
          picked={picked}
          onPick={pick}
        />
        <div id={askId} className="mt-9 animate-reveal-fade">
          <h2 className="font-voya-nui text-3xl leading-tight text-balance sm:text-4xl">{SHOP.ask}</h2>
          <p className="mt-3 text-[17px] text-slate-800">{SHOP.how}</p>
        </div>
        <p role="status" className="mt-4 min-h-7 text-[17px] font-semibold text-slate-800">
          {names.length > 0 && notForSale(names)}
        </p>
        <div className="mt-4 flex flex-col items-center gap-1">
          <Button busy={names.length === 0 || saving} onClick={() => void keep()}>
            {names.length === 1 ? SHOP.keepOne : SHOP.keep}
          </Button>
          <Button
            variant="quiet"
            size="sm"
            busy={saving}
            onClick={() => {
              if (settled()) onLater();
            }}
          >
            {SHOP.later}
          </Button>
        </div>
        {error && (
          <div className="mt-3 w-full max-w-sm text-left">
            <InlineNotice tone="error" message={error} />
          </div>
        )}
      </div>
    </SceneFrame>
  );
}

/** What it means that these are your favorites. */
export function Kept({
  masks,
  view,
  onWear,
  wearing,
  wearError,
  loaded,
  kept,
  onDone,
}: Omit<Shop, "favorites"> & { loaded: boolean; kept: Favorites; onDone: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const afterId = useId();
  const ruleId = useId();
  const settled = useSettled(SETTLE_MS);
  useEffect(() => continueRef.current?.focus({ preventScroll: true }), []);
  // The page only hears that you have favorites once this scene is over.
  const knowing = useMemo(() => ({ ...view, hasFavorites: true }), [view]);

  const wear = async (character: CharacterId, maskId: string | null, color?: string) => {
    if (!(await onWear(character, maskId, color))) return;
    if (maskId) sound.play("snap");
    // The button that asked leaves once someone wears one.
    continueRef.current?.focus({ preventScroll: true });
  };
  const searchers = SEARCHERS.map((id) => masks.find(({ mask_id }) => mask_id === id)).filter(
    (mask): mask is CollectionMask => mask !== undefined,
  );

  return (
    <SceneFrame label={LABEL} dialogRef={dialogRef} describedBy={`${afterId} ${ruleId}`}>
      <div className="relative flex w-full animate-reveal-fade flex-col items-center">
        <div className="flex justify-center gap-6">
          {masksOf(kept, masks).map((mask) => (
            <div key={mask.mask_id} className="relative w-28 sm:w-36">
              <ColoredMask
                maskId={mask.mask_id}
                color={displayColor(mask)}
                transparent={mask.transparent}
                alt={mask.name}
                priority
                className={`aspect-square w-full transform-gpu ${loaded ? "drop-shadow-art" : ""}`}
              />
              <FavoriteHeart className="absolute -left-1 -top-1 w-9 drop-shadow-sm sm:w-11" />
            </div>
          ))}
        </div>
        <div
          id={afterId}
          className="mt-7 max-w-[36ch] space-y-3 text-left text-[17px] leading-relaxed text-slate-800 text-pretty"
        >
          {SHOP.after.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <p id={ruleId} className="mt-5 max-w-[38ch] text-sm text-slate-600 text-pretty">
          {nowFavorites(namesOf(kept, masks))} {SHOP.change}
        </p>
        {!someoneSearches(view.company) && (
          <div className="mt-5 rounded-3xl bg-white/70 px-5 py-4 shadow-soft">
            <p className="text-sm text-slate-700">{SHOP.nobody}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {searchers.map((mask) => (
                <WearMaskButton
                  key={mask.mask_id}
                  maskId={mask.mask_id}
                  look={displayColor(mask)}
                  view={knowing}
                  busy={wearing !== null}
                  label={whoWears(mask.name)}
                  variant="secondary"
                  onChoose={({ character, next }) => void wear(character, next.mask_id, next.color)}
                  onTakeOff={() => void wear("you", null)}
                />
              ))}
            </div>
          </div>
        )}
        {wearError && (
          <div className="mt-3 w-full max-w-sm text-left">
            <InlineNotice tone="error" message={wearError} />
          </div>
        )}
        <Button
          ref={continueRef}
          className="mt-7"
          // Held down, Enter would run through what comes next.
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.repeat) event.preventDefault();
          }}
          onClick={() => {
            if (settled()) onDone();
          }}
        >
          Continue
        </Button>
      </div>
    </SceneFrame>
  );
}
