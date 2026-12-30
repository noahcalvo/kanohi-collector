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
  lights = false,
  motion,
  answers,
}: {
  /** Null is your old mask. */
  worn: Worn | null;
  expanded?: boolean;
  /** Lights up with a pointer on the head or its bubble. For where a press opens your sheet. */
  lights?: boolean;
  motion?: EquipMotion;
  /** For the picture in a FaceButton. The water stays still, as it does for a new mask. */
  answers?: boolean;
}) {
  const { mask_id, color } = worn ?? OLD_MASK;
  const def = masks.find((m) => m.mask_id === mask_id);
  return (
    <div
      aria-hidden="true"
      className={styles.stage}
      data-expanded={expanded}
      data-lights={lights || undefined}
    >
      <div className={styles.aura} />
      <div className={styles.glass} />
      <div className={styles.pool}>
        <i />
        <i />
        <i />
      </div>
      <div className={styles.glints}>
        <i />
        <i />
        <i />
      </div>
      <div className={styles.face}>
        <CharacterHead
          character="you"
          worn={worn}
          size={expanded ? "xl" : "lg"}
          motion={motion}
          answers={answers}
        />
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
