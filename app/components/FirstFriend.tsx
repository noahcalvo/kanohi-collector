"use client";

import { useEffect, useState } from "react";
import type { CharacterId, Worn } from "../../lib/types";
import { useEquipMotion } from "../hooks/useEquipMotion";
import { useMoments } from "../hooks/useMoments";
import { CharacterHead } from "./CharacterHead";

/** The eyes have gone out by now, and don't come back before the mask is on. */
const COVERED = [500];

/**
 * Whoever the first Kanohi brings. They come without a mask, and once they're `masked` it comes
 * to them and snaps on. `fast` speeds that up.
 */
export function FirstFriend({
  character,
  worn,
  masked,
  fast,
}: {
  character: CharacterId;
  worn: Worn;
  masked: boolean;
  fast: boolean;
}) {
  const { motion, putOn } = useEquipMotion({ fast });
  // The light of their eyes keeps to the holes of a mask, once there is one.
  const [covered, setCovered] = useState(false);
  useMoments(masked ? COVERED : null, fast, () => setCovered(true));

  useEffect(() => {
    if (masked) putOn();
  }, [masked, putOn]);

  return (
    <CharacterHead character={character} worn={worn} size="fill" motion={motion} bare={!covered} />
  );
}
