"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/app/components/Button";
import { ColoredMask } from "@/app/components/ColoredMask";
import { useMaskReady } from "@/app/hooks/useMaskReady";
import { useReturnFocus } from "@/app/hooks/useReturnFocus";
import { RARITY_STYLES } from "@/app/lib/rarityStyles";
import { RARITY_LABELS } from "@/lib/labels";
import {
  getStarterMaskRenderInfo,
  isStarterMaskId,
  type StarterMaskId,
  type StarterMaskRenderInfo,
} from "@/lib/tutorial/starterMasks";

function StarterMaskArt({ info }: { info: StarterMaskRenderInfo }) {
  const maskReady = useMaskReady(info.maskId);
  return (
    <div className={`h-24 w-24 shrink-0 ${maskReady ? "drop-shadow-art" : ""}`}>
      <ColoredMask
        maskId={info.maskId}
        color={info.originalColor}
        transparent={info.transparent}
        alt=""
        className="h-full w-full"
      />
    </div>
  );
}

export function ClaimGreatMaskSection(props: {
  starterMaskIds: readonly string[];
  reviewMode: boolean;
  advancing?: boolean;
  onClaimMask: (maskId: string) => Promise<boolean>;
  onAdvance: () => void;
}) {
  const [selectedMaskId, setSelectedMaskId] = useState<StarterMaskId | null>(
    null,
  );
  const pickButtonRef = useRef<HTMLButtonElement>(null);
  const mountedRef = useRef(true);
  const [claiming, setClaiming] = useState(false);

  const selectedInfo = useMemo(() => {
    if (!selectedMaskId) return null;
    return getStarterMaskRenderInfo(selectedMaskId);
  }, [selectedMaskId]);

  const dialogOpen = selectedInfo !== null && !props.reviewMode;
  useReturnFocus(dialogOpen);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (props.reviewMode) {
      setSelectedMaskId(null);
      setClaiming(false);
    }
  }, [props.reviewMode]);

  const busy = claiming || Boolean(props.advancing);

  useEffect(() => {
    if (!dialogOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) setSelectedMaskId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    if (!busy) pickButtonRef.current?.focus();

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, dialogOpen]);

  const closeDialog = () => {
    if (claiming) return;
    setSelectedMaskId(null);
  };

  return (
    <section className="select-none text-center">
      <header className="space-y-1">
        <div className="text-xs uppercase tracking-widest text-slate-500">
          Choose your starter mask
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Claim a Great Mask
        </h2>
        {props.reviewMode ? (
          <div className="text-xs text-slate-500">
            Review mode — rewards are not granted.
          </div>
        ) : null}
      </header>

      <ul className="mt-6 grid grid-cols-2 justify-items-center gap-6 sm:grid-cols-3">
        {props.starterMaskIds.map((maskId) => {
          if (!isStarterMaskId(maskId)) return null;
          const info = getStarterMaskRenderInfo(maskId);
          return (
            <li key={maskId}>
              <button
                type="button"
                aria-label={`Choose ${info.name}`}
                disabled={busy || props.reviewMode}
                onClick={(e) => {
                  // Safari doesn't focus a clicked button; the dialog returns focus here.
                  e.currentTarget.focus({ preventScroll: true });
                  setSelectedMaskId(maskId);
                }}
                className={`flex flex-col items-center gap-2 rounded-3xl p-3 transition duration-500 ease-out enabled:hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 motion-reduce:transform-none motion-reduce:transition-none ${
                  busy ? "opacity-60" : ""
                }`}
              >
                <StarterMaskArt info={info} />
                <span className="text-sm font-medium text-slate-900">{info.name}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {props.reviewMode && (
        <Button size="lg" className="mt-8" onClick={props.onAdvance} disabled={props.advancing}>
          {props.advancing ? "Continuing…" : "Continue"}
        </Button>
      )}

      {dialogOpen && (
        <div className="fixed inset-0 z-dialog overflow-y-auto overscroll-contain bg-slate-200/70 backdrop-blur-sm">
          <div
            className="flex min-h-full items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeDialog();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="starter-mask-dialog-title"
              className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-float"
            >
              <Button
                variant="quiet"
                size="sm"
                className="absolute right-3 top-3"
                disabled={claiming}
                onClick={closeDialog}
              >
                Close
              </Button>

              <div className="flex items-center gap-4 pr-16 text-left">
                <StarterMaskArt info={selectedInfo} />
                <div className="min-w-0">
                  <h3
                    id="starter-mask-dialog-title"
                    className="text-xl font-semibold tracking-tight text-slate-900"
                  >
                    {selectedInfo.name}
                  </h3>
                  <span
                    className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${RARITY_STYLES[selectedInfo.baseRarity].badge}`}
                  >
                    {RARITY_LABELS[selectedInfo.baseRarity]}
                  </span>
                  <p className="mt-1 text-sm text-slate-600">
                    Original bearer: {selectedInfo.origin}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                {selectedInfo.description}
              </p>

              <Button
                ref={pickButtonRef}
                size="lg"
                className="mt-5 w-full"
                disabled={claiming}
                onClick={async () => {
                  if (claiming) return;
                  setClaiming(true);
                  const ok = await props.onClaimMask(selectedInfo.maskId);
                  if (!ok && mountedRef.current) setClaiming(false);
                  // On success, the button stays busy until the parent refresh
                  // advances the tutorial step and unmounts this section.
                }}
              >
                {claiming ? "Claiming…" : "Pick this mask"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
