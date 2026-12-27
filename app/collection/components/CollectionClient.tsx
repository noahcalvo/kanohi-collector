"use client";

import { useMemo, useState } from "react";
import { compareMaskIds } from "../../../lib/maskOrder";
import type { CollectionMask, Rarity, Mask, MePayload } from "../../../lib/types";

import { InlineNotice } from "../../components/InlineNotice";
import { useColorPicker } from "../../hooks/useColorPicker";
import { useEquipMask } from "../../hooks/useEquipMask";
import { useMe } from "../../hooks/useMe";
import CollectionLoading from "../loading";
import { Album } from "./Album";
import FullCollectionSection from "./FullCollection";
import { GenerationSection } from "./GenerationSection";

interface CollectionClientProps {
  initialMe: MePayload;
  /** The change id that came with the server data, see savedChanges.ts. */
  requestedAfter?: string;
  allMasks: Mask[];
}

export function CollectionClient({
  initialMe,
  requestedAfter,
  allMasks,
}: CollectionClientProps) {
  // Use the hook to get real-time updates, but start with server data
  const {
    me,
    outdated,
    refreshMe,
    applyColor,
    loading: meLoading,
    error: meError,
    clearError: clearMeError,
  } = useMe({
    initialMe,
    requestedAfter,
  });
  const currentMe = me ?? initialMe;

  const { equip, equipping, equipError, clearEquipError } = useEquipMask({
    refreshMe,
  });

  const { changeColor, changing, pending, changeError, clearChangeError } =
    useColorPicker({ refreshMe, onSaved: applyColor });

  const [expandedGenerations, setExpandedGenerations] = useState<Set<number>>(
    new Set([1]),
  );

  const toggleGeneration = (gen: number) => {
    setExpandedGenerations((prev) => {
      const next = new Set(prev);
      if (next.has(gen)) {
        next.delete(gen);
      } else {
        next.add(gen);
      }
      return next;
    });
  };

  const maskNameById = useMemo(
    () =>
      new Map(
        currentMe?.collection?.map((m) => [m.mask_id, m.name] as const) ?? [],
      ),
    [currentMe?.collection],
  );

  const currentToaEquipped = useMemo(() => {
    const equipped = currentMe?.equipped.find((e) => e.equipped_slot === "TOA");
    if (!equipped) return null;
    return {
      maskId: equipped.mask_id,
      name: maskNameById.get(equipped.mask_id) ?? equipped.mask_id,
      color: equipped.equipped_color,
      transparent: currentMe?.collection.find(
        (c) => c.mask_id === equipped.mask_id,
      )?.transparent,
      offsetY: currentMe?.collection.find((c) => c.mask_id === equipped.mask_id)
        ?.offsetY,
    };
  }, [currentMe?.equipped, currentMe?.collection, maskNameById]);

  const currentTuragaEquipped = useMemo(() => {
    const equipped = currentMe?.equipped.find(
      (e) => e.equipped_slot === "TURAGA",
    );
    if (!equipped) return null;
    return {
      maskId: equipped.mask_id,
      name: maskNameById.get(equipped.mask_id) ?? equipped.mask_id,
      color: equipped.equipped_color,
      transparent: currentMe?.collection.find(
        (c) => c.mask_id === equipped.mask_id,
      )?.transparent,
      offsetY: currentMe?.collection.find((c) => c.mask_id === equipped.mask_id)
        ?.offsetY,
    };
  }, [currentMe?.equipped, currentMe?.collection, maskNameById]);

  // Group masks by generation, then by rarity, sorted by mask_id
  const masksByGeneration = useMemo(() => {
    if (!currentMe?.collection)
      return new Map<number, Map<Rarity, CollectionMask[]>>();

    const grouped = new Map<number, Map<Rarity, CollectionMask[]>>();

    currentMe.collection.forEach((mask) => {
      const gen = mask.generation;
      if (!grouped.has(gen)) {
        grouped.set(gen, new Map());
      }
      const genGroup = grouped.get(gen)!;

      if (!genGroup.has(mask.rarity)) {
        genGroup.set(mask.rarity, []);
      }
      genGroup.get(mask.rarity)!.push(mask);
    });

    // Sort masks within each rarity group by mask_id
    grouped.forEach((genMap) => {
      genMap.forEach((masks) => {
        masks.sort((a, b) => compareMaskIds(a.mask_id, b.mask_id));
      });
    });

    return grouped;
  }, [currentMe?.collection]);

  const sortedGenerations = useMemo(() => {
    return Array.from(masksByGeneration.keys()).sort((a, b) => a - b);
  }, [masksByGeneration]);

  // Count total available masks by generation and rarity
  const totalMasksByGenRarity = useMemo(() => {
    const totals = new Map<number, Map<Rarity, number>>();
    allMasks.forEach((mask) => {
      if (!totals.has(mask.generation)) {
        totals.set(mask.generation, new Map());
      }
      const genMap = totals.get(mask.generation)!;
      genMap.set(mask.base_rarity, (genMap.get(mask.base_rarity) || 0) + 1);
    });
    return totals;
  }, [allMasks]);

  const rarityOrder: Rarity[] = ["MYTHIC", "RARE", "COMMON"];

  if (outdated) return <CollectionLoading />;

  return (
    <div className="space-y-6">
      <section className="card">
        {currentMe ? (
          currentMe.collection.length === 0 ? (
            <p className="text-slate-500 text-sm mt-3">
              No masks owned yet. Open a pack to start collecting.
            </p>
          ) : (
            <div className="mt-3 space-y-4">
              {sortedGenerations.map((gen) => (
                <GenerationSection
                  key={gen}
                  gen={gen}
                  isExpanded={expandedGenerations.has(gen)}
                  onToggle={() => toggleGeneration(gen)}
                  genMasks={masksByGeneration.get(gen)!}
                  totalMasksByGenRarity={totalMasksByGenRarity}
                  rarityOrder={rarityOrder}
                  maskNameById={maskNameById}
                  onEquip={equip}
                  equipping={equipping}
                  onChangeColor={changeColor}
                  changing={changing}
                  pendingColor={pending}
                  currentToaEquipped={currentToaEquipped}
                  currentTuragaEquipped={currentTuragaEquipped}
                />
              ))}
            </div>
          )
        ) : (
          <p className="text-slate-500 text-sm mt-3">Loading...</p>
        )}
      </section>

      <Album allMasks={allMasks} collection={currentMe.collection} />

      <FullCollectionSection masks={currentMe?.collection ?? []} />

      {/* Floats above the nav, so errors are seen from anywhere in the list. */}
      {(meError || equipError || changeError) && (
        <div className="fixed inset-x-4 bottom-28 z-nav mx-auto max-w-md space-y-2">
          {meError && (
            <div className="rounded-2xl shadow-float">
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
            </div>
          )}
          {equipError && (
            <div className="rounded-2xl shadow-float">
              <InlineNotice
                tone="error"
                message={equipError}
                actionLabel="Dismiss"
                onAction={clearEquipError}
              />
            </div>
          )}
          {changeError && (
            <div className="rounded-2xl shadow-float">
              <InlineNotice
                tone="error"
                message={changeError}
                actionLabel="Dismiss"
                onAction={clearChangeError}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
