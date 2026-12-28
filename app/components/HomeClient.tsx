"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { memo, useCallback, useMemo, useRef } from "react";
import HomeLoading from "../(home)/loading";
import { SLOT_LABELS, slotLine } from "../../lib/labels";
import type { EquipSlot, MePayload, StatusPayload } from "../../lib/types";
import { ArtCard } from "../components/ArtCard";
import { buttonClasses } from "../components/Button";
import { InlineNotice } from "../components/InlineNotice";
import { EquippedMaskCard } from "../components/MaskCards";
import { NakedHead } from "../components/NakedHead";
import { PackArea } from "../components/PackArea";
import { PackOpeningModalLazy } from "../components/PackOpeningModalLazy";
import { useColorPicker } from "../hooks/useColorPicker";
import { useEquipMask } from "../hooks/useEquipMask";
import { useMe } from "../hooks/useMe";
import { usePackOpening } from "../hooks/usePackOpening";
import { useStatus } from "../hooks/useStatus";

interface HomeClientProps {
  initialStatus: StatusPayload;
  initialMe: MePayload;
  /** The change id that came with the server data, see savedChanges.ts. */
  requestedAfter?: string;
  isGuest?: boolean;
  tutorialCta?: "start" | "resume" | null;
}

// Memoized empty slot card component for better performance
const EmptySlotCard = memo(({ slot }: { slot: "TOA" | "TURAGA" }) => (
  <ArtCard
    label={`${SLOT_LABELS[slot]} slot, empty`}
    popover={
      <div className="w-full px-4 text-center">
        <div className="text-sm font-semibold text-slate-900">
          {SLOT_LABELS[slot]} slot
        </div>
        <div className="text-sm text-slate-600 mt-2">Nothing equipped.</div>
        <Link
          href="/collection"
          className={buttonClasses({ variant: "secondary", size: "sm", className: "mt-4 gap-1" })}
        >
          Equip from Collection
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    }
  >
    <div className="text-[11px] text-slate-500 tracking-wide">{slotLine(slot)}</div>
    <div className="mt-4 flex items-center justify-center">
      <NakedHead size="md" eyeColor="#FF0000" />
    </div>
    <div className="mt-3 px-2">
      <div className="h-[28px]"></div>
    </div>
  </ArtCard>
));

EmptySlotCard.displayName = "EmptySlotCard";

export function HomeClient({
  initialStatus,
  initialMe,
  requestedAfter,
  isGuest,
  tutorialCta,
}: HomeClientProps) {
  // Use hooks for real-time updates, but start with server data
  const {
    status,
    outdated: statusOutdated,
    refreshStatus,
    loading: statusLoading,
    error: statusError,
    clearError: clearStatusError,
  } = useStatus({ initialStatus, requestedAfter });
  const {
    me,
    outdated: meOutdated,
    refreshMe,
    applyColor,
    loading: meLoading,
    error: meError,
    clearError: clearMeError,
  } = useMe({ initialMe, requestedAfter });

  const currentStatus = status ?? initialStatus;
  const currentMe = me ?? initialMe;
  const packAreaRef = useRef<HTMLElement>(null);

  const secondsFromServer = currentStatus?.time_to_next_pack ?? currentStatus?.time_to_ready ?? 0;

  const {
    opening,
    results,

    packOverlayOpen,
    packOverlayStage,

    packError,
    clearPackError,
    packLost,

    openPack: openPackInternal,
    closePackOverlay,
    advanceToNextStage,
    onPackShaken,
  } = usePackOpening({
    packReady: Boolean(currentStatus?.pack_ready),
    refreshStatus,
    refreshMe,
  });

  const error = packError;

  // Equipping can change the pack cap and timer, not just the loadout.
  const refreshAfterEquip = useCallback(async () => {
    await Promise.all([refreshMe(), refreshStatus()]);
  }, [refreshMe, refreshStatus]);

  const { equip, equipping, equipError, clearEquipError } = useEquipMask({
    refreshMe: refreshAfterEquip,
  });
  const { changeColor, changing, pending, changeError, clearChangeError } =
    useColorPicker({
      refreshMe,
      onSaved: applyColor,
    });
  const combinedError = packOverlayOpen ? null : error ?? equipError ?? changeError;

  const modalActionError = packOverlayOpen ? equipError ?? changeError : null;
  const dismissModalActionError = () => {
    clearEquipError();
    clearChangeError();
  };

  const openPack = useCallback(async () => {
    // Preserve prior behavior: opening a pack clears any existing error.
    clearPackError();
    clearEquipError();
    clearChangeError();
    await openPackInternal();
  }, [clearPackError, clearEquipError, clearChangeError, openPackInternal]);

  const packsAvailable = currentStatus?.stored_packs ?? (currentStatus?.pack_ready ? 1 : 0);
  // The last pack may be out of storage without the player having seen it.
  const packsToOpen = Math.max(packsAvailable, packLost ? 1 : 0);
  const earningPaused = Boolean(currentStatus?.earning_paused);

  const equipAndClear = useCallback(async (
    maskId: string,
    slot: EquipSlot,
    color?: string,
    transparent?: boolean,
  ) => {
    clearEquipError();
    await equip(maskId, slot, color, transparent);
  }, [clearEquipError, equip]);

  const changeColorAndClear = useCallback(async (maskId: string, color: string) => {
    clearChangeError();
    await changeColor(maskId, color);
  }, [clearChangeError, changeColor]);

  const maskNameById = useMemo(
    () =>
      new Map(
        currentMe?.collection?.map((m) => [m.mask_id, m.name] as const) ?? [],
      ),
    [currentMe?.collection],
  );

  const maskRarityById = useMemo(
    () =>
      new Map(
        currentMe?.collection?.map((m) => [m.mask_id, m.rarity] as const) ?? [],
      ),
    [currentMe?.collection],
  );

  const maskTransparentById = useMemo(
    () =>
      new Map(
        currentMe?.collection?.map(
          (m) => [m.mask_id, m.transparent] as const,
        ) ?? [],
      ),
    [currentMe?.collection],
  );

  const maskBuffTypeById = useMemo(
    () =>
      new Map(
        currentMe?.collection?.map((m) => [m.mask_id, m.buff_type] as const) ??
          [],
      ),
    [currentMe?.collection],
  );

  const maskOffsetYById = useMemo(
    () =>
      new Map(
        currentMe?.collection?.map(
          (m) => [m.mask_id, m.offsetY ?? 0] as const,
        ) ?? [],
      ),
    [currentMe?.collection],
  );

  const maskBuffBaseValueById = useMemo(
    () =>
      new Map(
        currentMe?.collection?.map(
          (m) => [m.mask_id, m.buff_base_value] as const,
        ) ?? [],
      ),
    [currentMe?.collection],
  );

  const equippedToa =
    currentMe?.equipped.find((m) => m.equipped_slot === "TOA") ?? null;
  const equippedTuraga =
    currentMe?.equipped.find((m) => m.equipped_slot === "TURAGA") ?? null;

  if (meOutdated || statusOutdated) return <HomeLoading />;

  return (
    <div className="">
      <PackOpeningModalLazy
        returnFocusFallbackRef={packAreaRef}
        open={packOverlayOpen}
        stage={packOverlayStage}
        results={results}
        packsRemaining={packOverlayStage === "done" ? packsAvailable : 0}
        errorMessage={packError}
        actionErrorMessage={modalActionError}
        onDismissActionError={
          modalActionError ? dismissModalActionError : undefined
        }
        onRetry={openPack}
        retrying={opening}
        onEquip={equipAndClear}
        equipping={equipping}
        onClose={closePackOverlay}
        onOpenNextPack={() => {
          openPack();
        }}
        onAdvance={advanceToNextStage}
        onPackShaken={onPackShaken}
        currentToaEquipped={
          equippedToa
            ? {
                maskId: equippedToa.mask_id,
                name:
                  maskNameById.get(equippedToa.mask_id) ?? equippedToa.mask_id,
                color: equippedToa.equipped_color,
                transparent: maskTransparentById.get(equippedToa.mask_id),
                offsetY: maskOffsetYById.get(equippedToa.mask_id),
              }
            : null
        }
        currentTuragaEquipped={
          equippedTuraga
            ? {
                maskId: equippedTuraga.mask_id,
                name:
                  maskNameById.get(equippedTuraga.mask_id) ??
                  equippedTuraga.mask_id,
                color: equippedTuraga.equipped_color,
                transparent: maskTransparentById.get(equippedTuraga.mask_id),
                offsetY: maskOffsetYById.get(equippedTuraga.mask_id),
              }
            : null
        }
      />

      <div className="space-y-6">
        {combinedError && (
          <InlineNotice
            tone="error"
            message={combinedError}
            actionLabel="Dismiss"
            onAction={() => {
              clearPackError();
              clearEquipError();
              clearChangeError();
            }}
          />
        )}

        {statusError && (
          <InlineNotice
            tone="error"
            message={statusError}
            actionLabel={statusLoading ? "Retrying…" : "Retry"}
            actionDisabled={statusLoading}
            onAction={() => {
              clearStatusError();
              refreshStatus();
            }}
          />
        )}

        {meError && (
          <InlineNotice
            tone="error"
            message={meError}
            actionLabel={meLoading ? "Retrying…" : "Retry"}
            actionDisabled={meLoading}
            onAction={() => {
              clearMeError();
              refreshMe();
            }}
          />
        )}

        {tutorialCta && (
          <div className="card text-center">
            <h2 className="text-lg font-semibold text-slate-900">Introduction</h2>
            <p className="mt-1 text-sm text-slate-600 text-pretty">
              {tutorialCta === "start"
                ? "Learn how masks work and claim your starter rewards."
                : "Continue the tutorial and claim your starter rewards."}
            </p>
            <Link href="/tutorial" className={buttonClasses({ className: "mt-4" })}>
              {tutorialCta === "start" ? "Start tutorial" : "Resume tutorial"}
            </Link>
          </div>
        )}

        <PackArea
          areaRef={packAreaRef}
          stored={packsToOpen}
          earningPaused={earningPaused}
          secondsToNext={secondsFromServer}
          syncKey={currentStatus}
          onCountdownReady={refreshStatus}
          canOpen={packsToOpen > 0 && !opening && !packOverlayOpen}
          onOpen={openPack}
        />

        {currentMe && (
          <section className="card">
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
              Equipped
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
              {equippedToa ? (
                <EquippedMaskCard
                  key={equippedToa.mask_id}
                  mask={equippedToa}
                  displayName={
                    maskNameById.get(equippedToa.mask_id) ?? equippedToa.mask_id
                  }
                  onChangeColor={changeColorAndClear}
                  changing={changing}
                  pendingColor={
                    pending?.maskId === equippedToa.mask_id ? pending.color : undefined
                  }
                  rarity={maskRarityById.get(equippedToa.mask_id) ?? "COMMON"}
                  transparent={maskTransparentById.get(equippedToa.mask_id)}
                  buffType={
                    maskBuffTypeById.get(equippedToa.mask_id) ?? "VISUAL"
                  }
                  buffBaseValue={
                    maskBuffBaseValueById.get(equippedToa.mask_id) ?? 0
                  }
                  offsetY={maskOffsetYById.get(equippedToa.mask_id) ?? 0}
                />
              ) : (
                <EmptySlotCard slot="TOA" />
              )}

              {equippedTuraga ? (
                <EquippedMaskCard
                  key={equippedTuraga.mask_id}
                  mask={equippedTuraga}
                  displayName={
                    maskNameById.get(equippedTuraga.mask_id) ??
                    equippedTuraga.mask_id
                  }
                  onChangeColor={changeColorAndClear}
                  changing={changing}
                  pendingColor={
                    pending?.maskId === equippedTuraga.mask_id ? pending.color : undefined
                  }
                  rarity={
                    maskRarityById.get(equippedTuraga.mask_id) ?? "COMMON"
                  }
                  transparent={maskTransparentById.get(equippedTuraga.mask_id)}
                  buffType={
                    maskBuffTypeById.get(equippedTuraga.mask_id) ?? "VISUAL"
                  }
                  buffBaseValue={
                    maskBuffBaseValueById.get(equippedTuraga.mask_id) ?? 0
                  }
                  offsetY={maskOffsetYById.get(equippedTuraga.mask_id) ?? 0}
                />
              ) : (
                <EmptySlotCard slot="TURAGA" />
              )}
            </div>
          </section>
        )}

        {isGuest && (
          <div className="card text-center">
            <p className="text-sm text-slate-600 text-pretty">
              You&apos;re playing as a guest. Create an account to keep your
              collection on every device.
            </p>
            <Link
              href="/sign-up"
              className={buttonClasses({ variant: "secondary", size: "sm", className: "mt-4" })}
            >
              Create account
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
