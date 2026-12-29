"use client";

import Image from "next/image";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { colorToHex } from "../../lib/colors";
import { masks as maskDefs } from "../../lib/staticData";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useSeen } from "../hooks/useSeen";
import { ColoredMask, maskShapeStyle } from "./ColoredMask";
import styles from "./MaskAct.module.css";

/** What each mask's movement is called in the stylesheet. */
export const ACT_NAMES: Record<string, string> = {
  "1": "hau",
  "2": "kaukau",
  "3": "miru",
  "4": "kakama",
  "5": "akaku",
  "6": "pakari",
  "7": "huna",
  "8": "rau",
  "9": "mahiki",
  "10": "komau",
  "11": "ruru",
  "12": "matatu",
};

const part = (name: string, content?: ReactNode, style?: CSSProperties) => (
  <span key={name} className={name.split(" ").map((word) => styles[word]).join(" ")} style={style}>
    {content}
  </span>
);

/** Everything in the scene but the mask and its shadow. */
function props(maskId: string, color: string): ReactNode {
  const another = (its: string) => (
    <ColoredMask maskId={maskId} color={its} alt="" className="h-full w-full" />
  );
  switch (ACT_NAMES[maskId]) {
    case "hau":
      return [part("shield"), part("snowball")];
    case "kaukau":
      return [
        part("water"),
        part("water front"),
        part("bubble"),
        part("bubble second"),
        part("bubble third"),
      ];
    case "kakama":
      return [part("streak"), part("streak low")];
    case "akaku":
      return [part("wall"), part("window", part("behind", another(color)))];
    case "pakari":
      return part("block");
    case "rau":
      return [part("words strange", "\u25c7 \u25a3 \u25c8"), part("words", "home")];
    case "mahiki":
      return part("twin", another(color));
    case "komau":
      return part("follower", another("standard"));
    case "ruru":
      return [
        part("dusk"),
        part("eyes"),
        part("shade", undefined, maskShapeStyle(maskId, color)),
      ];
    case "matatu":
      return part(
        "pebble",
        <Image src="/story/signs/po.png" alt="" fill unoptimized draggable={false} />,
      );
    default:
      return null;
  }
}

/**
 * A mask that shows what it can do, so nobody has to remember. It plays once when it comes
 * into view, and again on a tap. With reduced motion it's the one moment that says it best.
 */
export function MaskAct({ maskId, color }: { maskId: string; color: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const seen = useSeen(ref);
  const calm = usePrefersReducedMotion();
  const replay = () => {
    if (calm) return;
    ref.current?.getAnimations({ subtree: true }).forEach((animation) => {
      animation.cancel();
      animation.play();
    });
  };

  return (
    // For a mouse or a finger only: it adds nothing to the words next to it.
    <button
      ref={ref}
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      onMouseDown={(event) => event.preventDefault()}
      onClick={replay}
      className={[
        styles.act,
        styles[ACT_NAMES[maskId]],
        (seen || calm) && styles.play,
        calm && styles.still,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ "--color": colorToHex(color) } as CSSProperties}
    >
      {part("shadow")}
      {part(
        "mask",
        <ColoredMask
          maskId={maskId}
          color={color}
          transparent={maskDefs.find((def) => def.mask_id === maskId)?.transparent}
          alt=""
          className="h-full w-full"
        />,
      )}
      {props(maskId, color)}
    </button>
  );
}
