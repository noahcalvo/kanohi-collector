import { OLD_MASK } from "../../lib/company/cast";
import { masks } from "../../lib/staticData";
import type { Worn } from "../../lib/types";
import type { EquipMotion } from "../hooks/useEquipMotion";
import { CharacterHead } from "./CharacterHead";
import { ColoredMask } from "./ColoredMask";
import { OLD_MASK_LOOK } from "./HeroImage";
import styles from "./Reflection.module.css";

/**
 * You, above still water that gives your mask back faintly. Only you get this. It has no
 * controls and says nothing: whatever holds it does.
 */
export function Reflection({
  worn,
  expanded = false,
  motion,
}: {
  /** Null is your old mask. */
  worn: Worn | null;
  expanded?: boolean;
  motion?: EquipMotion;
}) {
  const { mask_id, color } = worn ?? OLD_MASK;
  const def = masks.find((m) => m.mask_id === mask_id);
  return (
    <div aria-hidden="true" className={styles.stage} data-expanded={expanded}>
      <div className={styles.glass} />
      <div className={styles.pool} />
      <div className={styles.face}>
        <CharacterHead character="you" worn={worn} size={expanded ? "xl" : "lg"} motion={motion} />
      </div>
      <div data-part="reflection" className={styles.water}>
        <div className={styles.mirror}>
          <ColoredMask
            maskId={mask_id}
            color={color}
            alt=""
            transparent={def?.transparent}
            className={worn ? "h-full w-full" : `h-full w-full ${OLD_MASK_LOOK}`}
          />
        </div>
      </div>
    </div>
  );
}
