"use client";

import Image from "next/image";
import { useRef } from "react";
import type { Picture, PictureName } from "../../../lib/story/pictures";
import { OLD_MASK_LOOK } from "../../components/HeroImage";
import { useSeen } from "../../hooks/useSeen";

// Carvings and your old mask have been there all along.
const ENTERS: Partial<Record<PictureName, string>> = {
  "koli-ball": "animate-roll-in",
  rahi: "animate-rise-in",
  "rahi-in-a-mask": "animate-rise-in",
  island: "animate-rise-in",
  crab: "animate-rise-in",
};

/** What a word in an entry looks like, for anyone who has forgotten. */
export function StoryPicture({ picture: { name, src, alt } }: { picture: Picture }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useSeen(ref);
  const enters = ENTERS[name];
  return (
    <span ref={ref} className="block">
      <Image
        src={src}
        alt={alt}
        width={72}
        height={72}
        unoptimized
        draggable={false}
        className={[
          name === "koli-ball" ? "h-10 w-10 md:h-12 md:w-12" : "h-14 w-14 md:h-[72px] md:w-[72px]",
          name === "old-mask" && OLD_MASK_LOOK,
          enters && (seen ? enters : "opacity-0"),
          "motion-reduce:animate-none motion-reduce:opacity-100",
        ]
          .filter(Boolean)
          .join(" ")}
      />
    </span>
  );
}
