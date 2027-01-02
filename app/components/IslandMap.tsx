"use client";

import { Check, ChevronRight } from "lucide-react";
import Image from "next/image";
import { Fragment, useCallback, useEffect, useId, useRef, useState, type MouseEvent } from "react";
import type { CompanyView } from "../../lib/company/choices";
import { REGIONS, type RegionKey } from "../../lib/exploration/regions";
import { regionView, type RegionView } from "../../lib/exploration/view";
import { MAP_TITLE, WHOLE_ISLAND, changedLine } from "../../lib/exploration/words";
import type { CollectionMask } from "../../lib/types";
import type { ExploringState } from "../hooks/useExploring";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useFullScreen } from "../hooks/useFullScreen";
import { EXTENT, ISLAND_SIZE, NAME_SPOT, regionAt, slideFor } from "../lib/islandLayout";
import styles from "./IslandMap.module.css";
import { ExploringNow, NotSaved, RegionCard, WholeIslandCard } from "./RegionCard";
import { RegionSign } from "./RegionSign";
import { SheetClose } from "./Sheet";

/** A region, or the whole island. */
type Place = RegionKey | "island";

/**
 * The map of the island, over the whole screen. Touching a place only opens its card, and only
 * the button on a card changes where the player explores. Whoever mounts it gives focus back.
 */
export function IslandMap({ onClose, ...places }: PlacesProps & { onClose: () => void }) {
  const [open, setOpen] = useState<Place | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFullScreen(true);
  useFocusTrap(dialogRef, true);
  useEffect(() => dialogRef.current?.focus({ preventScroll: true }), []);

  const { clearError } = places.exploring;
  const show = useCallback(
    (place: Place | null) => {
      clearError();
      setOpen(place);
    },
    [clearError],
  );

  // Stopped here, Escape never reaches the listener a dialog below has on window.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      if (open) show(null);
      else onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, open, show]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={MAP_TITLE}
      tabIndex={-1}
      className="fixed inset-0 z-dialog grid h-[100dvh] animate-reveal-fade grid-rows-[auto_1fr] overflow-y-auto overflow-x-hidden overscroll-contain bg-gradient-to-br from-slate-50 via-sky-50 to-slate-100 text-slate-900 [animation-duration:200ms] focus:outline-none"
    >
      <div
        data-part="top"
        className="sticky top-0 z-10 bg-gradient-to-b from-slate-50 from-70% to-slate-50/0 pt-[env(safe-area-inset-top)]"
      >
        <div className="relative mx-auto max-w-7xl">
          <div className="absolute right-[max(1.25rem,env(safe-area-inset-right))] top-3.5 size-11">
            <SheetClose onClose={onClose} />
          </div>
        </div>
        <div className={`${styles.heading} grid h-16 place-items-center`}>
          <h2 className="text-lg font-semibold lg:text-2xl">{MAP_TITLE}</h2>
        </div>
      </div>
      <IslandPlaces {...places} open={open} onOpen={show} />
    </div>
  );
}

interface PlacesProps {
  view: CompanyView<CollectionMask>;
  exploring: ExploringState;
}

/** What's on the map, on its own for the tests, as PowerList is. */
export function IslandPlaces({
  view,
  exploring,
  open,
  onOpen,
}: PlacesProps & {
  /** The place whose card is open. */
  open: Place | null;
  onOpen: (place: Place | null) => void;
}) {
  const id = useId();
  const choices = useRef<Partial<Record<Place, HTMLButtonElement | null>>>({});
  // A card takes the focused button with it. The choice it was about is there again.
  const lastOpen = useRef<Place | null>(null);
  useEffect(() => {
    if (!open && lastOpen.current) choices.current[lastOpen.current]?.focus({ preventScroll: true });
    lastOpen.current = open;
  }, [open]);

  const choose = async (region: RegionKey | null) => {
    const asked = lastOpen.current;
    // Another card may have been opened in the meantime.
    if ((await exploring.save(region)) && lastOpen.current === asked) onOpen(null);
  };
  const card = { exploring, onSave: choose, onClose: () => onOpen(null) };
  const regions = REGIONS.map((region) => regionView(region, view));
  const opened = regions.find(({ region }) => region.key === open);
  const choice = (place: Place, chosen: boolean, className: string) => ({
    ref: (button: HTMLButtonElement | null) => {
      choices.current[place] = button;
    },
    type: "button" as const,
    "aria-pressed": chosen,
    onClick: () => onOpen(place),
    className: `${styles.choice} press flex min-h-11 w-full items-center rounded-2xl border bg-white/80 px-3 text-left shadow-soft hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
      chosen ? "border-sky-400 ring-2 ring-sky-300" : "border-slate-200/70"
    } ${className}`,
  });

  return (
    <div className={styles.layout}>
      <div className={styles.stage}>
        <IslandPicture regions={regions} open={open} chosen={exploring.shown} onTouch={onOpen} />
      </div>
      <div className={styles.choices}>
        {/* A card says it itself, but may be closed before the answer is there. */}
        {!open && <NotSaved exploring={exploring} className="mb-3 lg:mb-0 lg:mt-3 lg:[grid-area:2/1]" />}
        {/* It keeps its place under a card, so nothing moves when that closes. */}
        <ul className={`grid grid-cols-2 gap-2 ${open ? "invisible" : ""}`}>
          <li className="col-span-full">
            <button {...choice("island", exploring.shown === null, "gap-3 py-1.5")}>
              <Image
                src="/story/island.png"
                alt=""
                width={36}
                height={36}
                unoptimized
                draggable={false}
                className="size-9"
              />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-sm font-semibold lg:text-base">{WHOLE_ISLAND.name}</span>{" "}
                <span className="block text-xs text-slate-600">{WHOLE_ISLAND.line}</span>
                {exploring.shown === null && <ExploringNow />}
              </span>{" "}
              <ChevronRight aria-hidden="true" className={`${styles.arrow} hidden size-5 text-slate-400`} />
            </button>
          </li>
          {regions.map((seen) => {
            const { key, allies } = seen.region;
            const changed = changedLine(seen);
            const changedId = `${id}-${key}`;
            return (
              <li key={key}>
                <button
                  {...choice(key, exploring.shown === key, "gap-2")}
                  aria-describedby={changed ? changedId : undefined}
                >
                  <RegionSign region={allies.region} className={`${styles.sign} size-[18px]`} />
                  <span className="flex-1 leading-tight">
                    <span className="block text-sm font-semibold lg:text-base">{allies.region}</span>{" "}
                    {exploring.shown === key && <ExploringNow />}
                  </span>
                  <ChevronRight aria-hidden="true" className={`${styles.arrow} hidden size-5 text-slate-400`} />
                </button>
                {/* Everyone else sees it in the picture. */}
                {changed && (
                  <span id={changedId} hidden>
                    {changed}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        {opened && <RegionCard key={opened.region.key} region={opened} {...card} />}
        {open === "island" && <WholeIslandCard {...card} />}
      </div>
    </div>
  );
}

/**
 * The island from above. The list beside it says and does the same, so screen readers and the
 * keyboard pass it by.
 */
function IslandPicture({
  regions,
  open,
  chosen,
  onTouch,
}: {
  regions: RegionView[];
  open: Place | null;
  chosen: RegionKey | null;
  onTouch: (region: RegionKey) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const opened = open === "island" ? null : open;
  const outlined = opened ?? chosen;

  // A card covers the lower part of a phone's screen, so the region it's about moves up.
  useEffect(() => {
    const place = () => setSlide(opened && boxRef.current ? slideUnderCard(boxRef.current, opened) : 0);
    place();
    window.addEventListener("resize", place);
    // A card grows when it says why a choice wasn't saved.
    const card = boxRef.current && cardOver(boxRef.current);
    const watcher = card ? new ResizeObserver(place) : null;
    if (card) watcher?.observe(card);
    return () => {
      window.removeEventListener("resize", place);
      watcher?.disconnect();
    };
  }, [opened]);

  const touch = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const named = (event.target as HTMLElement).dataset.region as RegionKey | undefined;
    const region =
      named ??
      regionAt(
        ((event.clientX - box.left) / box.width) * ISLAND_SIZE.width,
        ((event.clientY - box.top) / box.height) * ISLAND_SIZE.height,
      );
    if (region) onTouch(region);
  };

  return (
    <div ref={boxRef} className={styles.island}>
      <div
        aria-hidden="true"
        data-part="island"
        onClick={touch}
        className="relative aspect-[116/152] cursor-pointer select-none transition-transform duration-500 ease-out motion-reduce:transition-none"
        style={{ transform: slide ? `translateY(${slide}px)` : undefined }}
      >
        <Image
          src="/map/sea.png"
          alt=""
          width={144}
          height={180}
          unoptimized
          draggable={false}
          loading="eager"
          className={styles.sea}
        />
        <Layer name="island" />
        {regions.map(({ region: { key }, residents: [toa, turaga], lit }) => (
          <Fragment key={key}>
            {lit && <Layer name={`${key}-lit`} />}
            {toa.complete && <Layer name={`${key}-toa`} />}
            {turaga.complete && <Layer name={`${key}-turaga`} />}
          </Fragment>
        ))}
        {outlined && <Layer key={outlined} name={`${outlined}-edge`} fades />}
        {REGIONS.map(({ key, allies }) => (
          <span
            key={key}
            data-region={key}
            data-chosen={chosen === key || undefined}
            className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold shadow-soft lg:px-2.5 lg:py-1 lg:text-sm ${
              chosen === key ? "bg-slate-900 text-white" : "bg-white/90"
            }`}
            style={{
              left: `${(NAME_SPOT[key][0] / ISLAND_SIZE.width) * 100}%`,
              top: `${(NAME_SPOT[key][1] / ISLAND_SIZE.height) * 100}%`,
            }}
          >
            {chosen === key && <Check className="pointer-events-none size-3" strokeWidth={3} />}
            {allies.region}
          </span>
        ))}
      </div>
    </div>
  );
}

/** One drawing of public/map, over the ones before it. */
function Layer({ name, fades = false }: { name: string; fades?: boolean }) {
  return (
    <Image
      src={`/map/${name}.png`}
      alt=""
      {...ISLAND_SIZE}
      unoptimized
      draggable={false}
      loading="eager"
      className={`pointer-events-none absolute inset-0 size-full [image-rendering:pixelated] ${
        fades ? "animate-reveal-fade [animation-duration:300ms]" : ""
      }`}
    />
  );
}

const cardOver = (box: HTMLElement) =>
  box.closest('[role="dialog"]')?.querySelector('[data-part="card"]') ?? null;

/** How far the picture has to move for the region to be clear of its card, if that covers it. */
function slideUnderCard(box: HTMLElement, region: RegionKey): number {
  const card = cardOver(box)?.getBoundingClientRect();
  const top = box.closest('[role="dialog"]')?.querySelector('[data-part="top"]')?.getBoundingClientRect();
  const { left, right, top: start, height } = box.getBoundingClientRect();
  // On a wide screen the card stands beside the picture.
  if (!card || !top || card.left >= right || card.right <= left) return 0;
  const cell = height / ISLAND_SIZE.height;
  const { top: first, bottom: last } = EXTENT[region];
  return slideFor(
    { top: start + first * cell, bottom: start + last * cell },
    { top: top.bottom, bottom: card.top - 8 },
  );
}
