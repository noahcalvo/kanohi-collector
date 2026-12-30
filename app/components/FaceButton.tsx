"use client";

import type { ReactNode } from "react";
import { character as castMember } from "../../lib/company/cast";
import type { CharacterId } from "../../lib/types";
import type { EquipMotion } from "../hooks/useEquipMotion";
import { useFaceTap } from "../hooks/useFaceTap";

/**
 * A face up close, which answers a tap. The button lies empty over the picture, so
 * it takes no room of its own and leaves nothing to select or drag. Nothing says it's there
 * but the pointer: it's for the player to find.
 */
export function FaceButton({
  character,
  motion,
  equipping,
  children,
}: {
  character: CharacterId;
  /** The same one the picture has. */
  motion: EquipMotion;
  equipping: boolean;
  /** The picture, with `answers`. */
  children: ReactNode;
}) {
  const tap = useFaceTap(character, motion.boxRef, equipping);
  return (
    <div className="relative flex justify-center">
      {children}
      <button
        type="button"
        aria-label={character === "you" ? "Your face" : `${castMember(character).name}'s face`}
        onClick={tap}
        className="absolute left-1/2 top-1/2 z-10 size-40 -translate-x-1/2 -translate-y-1/2 touch-manipulation select-none rounded-3xl [-webkit-tap-highlight-color:transparent] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
      />
    </div>
  );
}
