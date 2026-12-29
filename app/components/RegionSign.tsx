"use client";

import Image from "next/image";
import { useRef } from "react";
import { useSeen } from "../hooks/useSeen";
import styles from "./RegionSign.module.css";

const SIGNS: Record<string, string> = {
  "Ta-Wahi": "ta",
  "Ga-Wahi": "ga",
  "Le-Wahi": "le",
  "Po-Wahi": "po",
  "Ko-Wahi": "ko",
  "Onu-Wahi": "onu",
};

/** A region's flame, wave, leaf, stone, snowflake or crystal. Always next to its name. */
export function RegionSign({ region, className = "h-[18px] w-[18px]" }: { region: string; className?: string }) {
  const ref = useRef<HTMLImageElement>(null);
  const seen = useSeen(ref);
  const sign = SIGNS[region];
  return (
    <Image
      ref={ref}
      src={`/story/signs/${sign}.png`}
      alt=""
      width={18}
      height={18}
      unoptimized
      draggable={false}
      className={`shrink-0 ${seen ? styles[sign] : ""} ${className}`}
    />
  );
}
