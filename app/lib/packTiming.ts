/** How long the pack takes to lift open and fade, before the first mask. */
export const PACK_LIFT_MS = 900;

/**
 * Opens the pack anyway this long after its masks arrive, in case the browser runs no
 * animations. Longer than two shakes, which is the most it should have to wait.
 */
export const PACK_SHAKE_LIMIT_MS = 4000;
