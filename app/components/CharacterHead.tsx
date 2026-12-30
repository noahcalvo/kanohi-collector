import { OLD_MASK } from "../../lib/company/cast";
import { masks } from "../../lib/staticData";
import type { CharacterId, Worn } from "../../lib/types";
import type { EquipMotion } from "../hooks/useEquipMotion";
import { HeroImage, type HeroSize } from "./HeroImage";

/** Someone's head in what they wear. Without a mask it's you, in your old one. */
export function CharacterHead({
  character,
  worn,
  size,
  motion,
  bare,
  answers,
}: {
  character: CharacterId;
  worn: Worn | null;
  size?: HeroSize;
  motion?: EquipMotion;
  /** What they wear isn't on yet: `motion` will bring it. */
  bare?: boolean;
  /** For the picture in a FaceButton. */
  answers?: boolean;
}) {
  const { mask_id, color } = worn ?? OLD_MASK;
  const def = masks.find((m) => m.mask_id === mask_id);
  return (
    <HeroImage
      maskId={mask_id}
      color={color}
      // Names and masks are always in the words next to it.
      alt=""
      size={size}
      transparent={def?.transparent}
      maskOffsetY={def?.maskOffsetY}
      showBaseHead
      wearer={character}
      motion={motion}
      bare={bare}
      answers={answers}
    />
  );
}
