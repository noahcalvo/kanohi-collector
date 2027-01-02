"use client";

import { useMemo, useState } from "react";
import { buildAlbum, openingMask } from "../../../lib/album";
import { bearerUnmet, unmet, wearersOf } from "../../../lib/company/choices";
import { NO_FAVORITES, favoriteOf, someoneSearches, type Favorites } from "../../../lib/favorites";
import { foundLine, wornByLine } from "../../../lib/labels";
import { displayColor } from "../../../lib/portraits";
import type { CollectionMask, Mask, MePayload } from "../../../lib/types";
import { InlineNotice } from "../../components/InlineNotice";
import { LessonsContext } from "../../components/Lesson";
import { PlayerEyes } from "../../components/PlayerEyes";
import { UndiscoveredMasks } from "../../components/UndiscoveredMasks";
import { useColorPicker } from "../../hooks/useColorPicker";
import { useFavorites } from "../../hooks/useFavorites";
import { useLessons } from "../../hooks/useLessons";
import { useMe } from "../../hooks/useMe";
import { sound } from "../../lib/sound/sound";
import CollectionLoading from "../loading";
import { MaskDetails } from "./MaskDetails";
import { MaskStrip } from "./MaskStrip";

interface CollectionClientProps {
  initialMe: MePayload;
  /** The change id that came with the server data, see savedChanges.ts. */
  requestedAfter?: string;
  allMasks: Mask[];
}

export function CollectionClient({ initialMe, requestedAfter, allMasks }: CollectionClientProps) {
  // Use the hook to get real-time updates, but start with server data
  const {
    me,
    outdated,
    refreshMe,
    applyColor,
    loading: meLoading,
    error: meError,
    clearError: clearMeError,
  } = useMe({ initialMe, requestedAfter });
  const { company, collection, scenes, lessons: unseen } = me;
  const lessons = useLessons(unseen);

  const [picks, setPicks] = useState<Record<string, string>>({});
  const { changeColor, changing, pending, changeError, clearChangeError } = useColorPicker({
    refreshMe,
    onSaved: (id, color) => {
      setPicks((previous) => ({ ...previous, [id]: color }));
      applyColor(id, color);
    },
  });

  // Null until the little shop has been seen, and an older server leaves it out.
  const favorites = useFavorites({ favorites: me.favorites ?? NO_FAVORITES, refreshMe });
  const shownFavorites = me.favorites ? favorites.shown : null;

  const [pickedId, setPickedId] = useState<string | null>(null);
  const { found, toDiscover, colorsFound } = useMemo(
    () => buildAlbum(allMasks, collection),
    [allMasks, collection],
  );

  if (outdated) return <CollectionLoading />;

  const mask =
    found.find(({ mask_id }) => mask_id === pickedId) ?? openingMask(found, company);
  // A color shows as soon as it's picked, and goes back if it can't be saved.
  const colorOf = (item: CollectionMask) =>
    pending?.maskId === item.mask_id ? pending.color : picks[item.mask_id] ?? displayColor(item);

  const changeFavorite = async (next: Favorites, { rarity }: CollectionMask) => {
    const favorite = favoriteOf(next, rarity);
    // Only this rarity is sent, as another tab may have changed the other one.
    const saved = await favorites.save(
      rarity === "COMMON" ? { common: favorite } : { rare: favorite },
    );
    // Taking one off is silent.
    if (saved && favorite) sound.play("named");
  };

  const page = (
    <LessonsContext.Provider value={lessons}>
      <div className="space-y-6">
        {mask ? (
          <>
            <p className="-mt-3 flex flex-wrap gap-x-5 text-slate-600">
              <span>{foundLine(found.length, "mask")}</span>
              <span>{foundLine(colorsFound, "color")}</span>
            </p>
            <MaskStrip
              masks={found}
              toDiscover={toDiscover}
              pickedId={mask.mask_id}
              favorites={shownFavorites}
              colorOf={colorOf}
              onPick={setPickedId}
            />
            <MaskDetails
              mask={mask}
              color={colorOf(mask)}
              pickable={found}
              wornBy={wornByLine(
                wearersOf(mask.mask_id, { company, masks: collection, unmet: unmet(scenes) }),
              )}
              bearerMet={!bearerUnmet(mask.mask_id, { unmet: unmet(scenes) })}
              onChangeColor={changeColor}
              busy={changing !== null}
              favorites={shownFavorites}
              searching={someoneSearches(company)}
              savingFavorite={favorites.saving}
              onChangeFavorite={(next) => void changeFavorite(next, mask)}
            />
          </>
        ) : (
          <section className="card text-center">
            <p className="text-slate-600">
              No masks owned yet. Open a pack to start collecting.
            </p>
            <div className="mt-4 flex justify-center">
              <UndiscoveredMasks count={toDiscover} />
            </div>
          </section>
        )}

        {/* Floats above the nav, so errors are seen from anywhere on the page. */}
        {(meError || changeError || favorites.error) && (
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
            {favorites.error && (
              <div className="rounded-2xl shadow-float">
                <InlineNotice
                  tone="error"
                  message={favorites.error}
                  actionLabel="Dismiss"
                  onAction={favorites.clearError}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </LessonsContext.Provider>
  );
  return <PlayerEyes.Provider value={me.eye_color}>{page}</PlayerEyes.Provider>;
}
