"use client";

import { useEffect, useState } from "react";
import type { CharacterId, Worn } from "../../lib/types";
import { useEquipMotion } from "../hooks/useEquipMotion";
import { CharacterHead } from "./CharacterHead";

/** The eyes have gone out by now, and don't come back before the mask is on. */
const COVERED_MS = 500;

/**
 * Whoever the first Kanohi brings. They come without a mask, and it's put on them: `coming` plays
 * that, and `at once` goes straight to the snap.
 */
export function FirstFriend({
  character,
  worn,
  mask,
}: {
  character: CharacterId;
  worn: Worn;
  mask: "off" | "coming" | "at once";
}) {
  const { motion, putOn } = useEquipMotion();
  // The light of their eyes keeps to the holes of a mask, once there is one.
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    if (mask === "off") return;
    const atOnce = mask === "at once";
    putOn({ atOnce });
    const timer = setTimeout(() => setCovered(true), atOnce ? 0 : COVERED_MS);
    return () => clearTimeout(timer);
  }, [mask, putOn]);

  return (
    <CharacterHead character={character} worn={worn} size="fill" motion={motion} bare={!covered} />
  );
}
