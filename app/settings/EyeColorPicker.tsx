"use client";

import { useState } from "react";
import { EYE_COLORS, EYE_COLOR_NAMES, eyeColorOf, type EyeColor } from "../../lib/company/eyeColors";
import { colorLabel } from "../../lib/labels";
import type { MePayload } from "../../lib/types";
import { CharacterHead } from "../components/CharacterHead";
import { ColorPicker } from "../components/ColorPicker";
import { InlineNotice } from "../components/InlineNotice";
import { PlayerEyes } from "../components/PlayerEyes";
import { useMe } from "../hooks/useMe";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { saveChange } from "../lib/savedChanges";

export function EyeColorPicker(props: { initialMe: MePayload; requestedAfter: string | undefined }) {
  const { me, outdated, refreshMe, applyEyeColor, error, clearError } = useMe(props);
  const [pending, setPending] = useState<EyeColor | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const worn = me.company.find((member) => member.character === "you")?.worn ?? null;
  const notice = saveError ?? error;
  const shown = pending ?? eyeColorOf(me.eye_color);

  async function choose(color: EyeColor) {
    if (pending || outdated || color === shown) return;
    setPending(color);
    setSaveError(null);
    try {
      const saved = await saveChange(() =>
        fetchJson<{ eye_color: EyeColor }>("/api/me/eye-color", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ color }),
        }),
      );
      applyEyeColor(saved.eye_color);
    } catch (err) {
      setSaveError(formatApiErrorMessage(err));
    } finally {
      setPending(null);
      void refreshMe();
    }
  }

  return (
    <fieldset className="min-w-0">
      <legend className="font-semibold">Eye color</legend>
      <p className="text-sm text-slate-600">Your friends can see this color.</p>
      <div className="flex flex-wrap items-center justify-evenly gap-x-4 gap-y-2 pt-8">
        <div aria-hidden="true" className="h-32 w-32">
          <PlayerEyes.Provider value={shown}>
            {!outdated && <CharacterHead character="you" worn={worn} size="lg" />}
          </PlayerEyes.Provider>
        </div>
        <div className="w-56 max-w-full space-y-2 text-center">
          <ColorPicker
            colors={EYE_COLOR_NAMES}
            currentColor={shown}
            onSelectColor={choose}
            busy={outdated || pending !== null}
            swatch={(color) => `rgb(${EYE_COLORS[color].glow})`}
          />
          <p className="text-sm text-slate-600">{colorLabel(shown)}</p>
        </div>
      </div>
      {notice && (
        <InlineNotice
          tone="error"
          message={notice}
          actionLabel="Dismiss"
          onAction={() => {
            setSaveError(null);
            clearError();
          }}
        />
      )}
    </fieldset>
  );
}
