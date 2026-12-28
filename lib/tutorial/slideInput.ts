export type SlideAction = "next" | "back";

const SWIPE_MIN_DISTANCE_PX = 44;
const SWIPE_HORIZONTAL_RATIO = 1.2;
const TAP_MAX_MOVEMENT_PX = 14;

/** What a finished press on the slideshow does, from how far the pointer moved. */
export function gestureAction(dx: number, dy: number): SlideAction | null {
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  if (absDx >= SWIPE_MIN_DISTANCE_PX && absDx >= absDy * SWIPE_HORIZONTAL_RATIO) {
    return dx < 0 ? "next" : "back";
  }
  return absDx <= TAP_MAX_MOVEMENT_PX && absDy <= TAP_MAX_MOVEMENT_PX ? "next" : null;
}

/** `onControl`: a button or link has focus, and handles Space and Enter itself. */
export function keyAction(key: string, onControl: boolean): SlideAction | null {
  if (key === "ArrowRight") return "next";
  if (key === "ArrowLeft") return "back";
  if (!onControl && (key === " " || key === "Enter")) return "next";
  return null;
}
