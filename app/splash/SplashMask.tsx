"use client";

import { ColoredMask } from "../components/ColoredMask";
import { useMaskReady } from "../hooks/useMaskReady";

const HAU_ID = "1";

/** The splash screen's red Hau. A client component only so its shadow can wait for the art. */
export function SplashMask() {
  const maskReady = useMaskReady(HAU_ID);

  return (
    <div className="animate-float motion-reduce:animate-none">
      <div className={`h-40 w-40 md:h-48 md:w-48 ${maskReady ? "drop-shadow-art" : ""}`}>
        <ColoredMask maskId={HAU_ID} color="red" alt="A red Kanohi Hau" className="h-full w-full" priority />
      </div>
    </div>
  );
}
