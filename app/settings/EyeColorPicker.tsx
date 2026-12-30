"use client";

import { useContext } from "react";
import { EYE_COLORS, type EyeColor } from "../../lib/company/eyeColors";
import { colorLabel } from "../../lib/labels";
import type { MePayload } from "../../lib/types";
import { CharacterHead } from "../components/CharacterHead";
import { ColorPicker } from "../components/ColorPicker";
import { PlayerEyes } from "../components/PlayerEyes";
import { useMe } from "../hooks/useMe";

const colors = Object.keys(EYE_COLORS) as EyeColor[];

export function EyeColorPicker(props: { initialMe: MePayload; requestedAfter: string | undefined }) {
  const { me, outdated } = useMe(props);
  const settings = useContext(PlayerEyes);
  if (!settings) return null;
  const worn = me.company.find((member) => member.character === "you")?.worn ?? null;

  return (
    <fieldset className="min-w-0">
      <legend className="font-semibold">Eye color</legend>
      <div className="pt-3 flex flex-wrap items-center justify-evenly gap-x-4 gap-y-2">
        <div aria-hidden="true" className="h-32 w-32">
          {!outdated && <CharacterHead character="you" worn={worn} size="lg" />}
        </div>
        <div className="w-56 max-w-full space-y-2 text-center">
          <ColorPicker
            colors={colors}
            currentColor={settings.color}
            onSelectColor={settings.choose}
            swatch={(color) => `rgb(${EYE_COLORS[color].glow})`}
          />
          <p className="text-sm text-slate-600">{colorLabel(settings.color)}</p>
        </div>
      </div>
    </fieldset>
  );
}
