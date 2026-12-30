import type { CharacterId } from "../../lib/types";

// How everyone answers a tap on their face: with the light of their eyes, and at most a
// small movement of the head. Who they are is in the timing. A mask never acts out its
// power here, as that's for rare moments.

type Ease = "linear" | "ease-in" | "ease-out" | "ease-in-out";
/** When, what, and how it gets there. Eased both ways if it doesn't say. */
type Step<T> = readonly [at: number, to: T, ease?: Ease];

/** Where the head is, from its place. `x` and `y` are in % of its size, `turn` in degrees. */
export interface HeadPose {
  x?: number;
  y?: number;
  turn?: number;
}

export interface FaceTap {
  ms: number;
  /** 0 is dark, 1 is how eyes always are, and 2 is as bright as they get. */
  light: readonly Step<number>[];
  /** Left out for someone who holds still. */
  head?: readonly Step<HeadPose>[];
  /** From when until when one eye is out. */
  wink?: readonly [from: number, to: number];
}

const LEWA: HeadPose = { x: -2, turn: -7 };
const NOKAMA: HeadPose = { x: -3, turn: -3 };
const MATAU: HeadPose = { x: 2, turn: 6 };
const NUJU: HeadPose = { x: -2.5, y: -2, turn: -3 };
const WHENUA: HeadPose = { y: 2, turn: 2 };
const YOU: HeadPose = { x: 1, turn: 5 };
const MAKU: HeadPose = { x: 2, y: 2.5, turn: 4 };
const MAKU_BETWEEN: HeadPose = { x: 0.5, y: 0.5, turn: 1 };
const ONEPU: HeadPose = { x: 3, turn: 3 };

export const FACE_TAPS: Record<CharacterId, FaceTap> = {
  // Curious, then up to something: a tilt, and a wink.
  you: {
    ms: 1250,
    light: [[0, 1], [260, 1.5, "ease-out"], [820, 1.5], [900, 2, "ease-out"], [1250, 1]],
    head: [[0, {}], [260, YOU, "ease-out"], [920, YOU], [1250, {}]],
    wink: [600, 800],
  },
  // Burns first and thinks later: flares up like a struck match, chin raised, and dies down.
  tahu: {
    ms: 950,
    light: [[0, 1], [60, 0.3], [130, 2, "ease-out"], [290, 1.3], [410, 1.8], [950, 1, "ease-out"]],
    head: [[0, {}], [60, {}], [150, { y: -2.5 }, "ease-out"], [410, { y: -2.5 }], [950, {}]],
  },
  // The tide: it goes out, she holds it there, and it comes back in.
  gali: {
    ms: 1750,
    light: [[0, 1], [450, 0.3], [650, 0.3], [1150, 1.9], [1750, 1]],
    head: [[0, {}], [500, { y: 2 }], [700, { y: 2 }], [1750, {}]],
  },
  // Long sky-fall, quick-stop. Hangs there, perfectly at ease.
  lewa: {
    ms: 1300,
    light: [[0, 1], [300, 1], [350, 2, "ease-out"], [800, 1.5], [1300, 1]],
    head: [[0, {}], [300, LEWA, "ease-in"], [800, LEWA], [1300, {}]],
  },
  // Glad to see you: two quick flashes, with a bump each.
  pohatu: {
    ms: 760,
    light: [[0, 1], [70, 2, "ease-out"], [220, 1], [340, 1], [410, 2, "ease-out"], [760, 1]],
    head: [
      [0, {}],
      [70, { y: 3 }, "ease-in"],
      [220, {}, "ease-out"],
      [340, {}],
      [410, { y: 3 }, "ease-in"],
      [600, {}, "ease-out"],
      [760, {}],
    ],
  },
  // One short, cold glance. He doesn't move, and that's all you get.
  kopaka: {
    ms: 420,
    light: [[0, 1], [50, 2, "ease-out"], [250, 2], [310, 1, "linear"], [420, 1]],
  },
  // Soft-spoken: a slow, warm glow, and a slow nod.
  onua: {
    ms: 1800,
    light: [[0, 1], [900, 1.8], [1800, 1]],
    head: [[0, {}], [900, { y: 3 }], [1800, {}]],
  },
  // Looks into the fire first: down to an ember, which catches.
  vakama: {
    ms: 1700,
    light: [[0, 1], [350, 0.1], [500, 0.1], [680, 0.6, "ease-out"], [840, 0.3], [1200, 1.9], [1700, 1]],
    head: [[0, {}], [400, { y: 2.5 }], [840, { y: 2.5 }], [1300, {}], [1700, {}]],
  },
  // Notices you, and makes room beside her.
  nokama: {
    ms: 1600,
    light: [[0, 1], [600, 1.6], [1000, 1.6], [1600, 1]],
    head: [[0, {}], [600, NOKAMA], [1000, NOKAMA], [1600, {}]],
  },
  // Far too fast for his age. He's back before you've seen it, and pleased with himself.
  matau: {
    ms: 700,
    light: [[0, 1], [110, 1.8, "ease-out"], [340, 1], [480, 2, "ease-out"], [700, 1]],
    head: [[0, {}], [110, MATAU, "ease-out"], [200, MATAU], [340, {}], [700, {}]],
  },
  // Unimpressed for a good while. Then one tap, as with a chisel.
  onewa: {
    ms: 1200,
    light: [[0, 1], [160, 0.4], [620, 0.4], [690, 1.8, "ease-in"], [1200, 1]],
    head: [[0, {}], [620, {}], [690, { y: 3 }, "ease-in"], [800, { y: 3 }], [1200, {}]],
  },
  // Goes on watching the sky. Two whistles and a click, in light, and then he looks back.
  nuju: {
    ms: 1800,
    light: [
      [0, 1],
      [300, 0.6],
      [480, 1.5],
      [650, 0.6],
      [830, 1.5],
      [1000, 0.6],
      [1050, 2, "ease-out"],
      [1130, 0.8],
      [1800, 1],
    ],
    head: [[0, {}], [300, NUJU], [1300, NUJU], [1800, {}]],
  },
  // A lamp that burns low, then a look at your mask that lasts a little too long.
  whenua: {
    ms: 1800,
    light: [[0, 1], [250, 0.5], [600, 1.7], [1500, 1.7], [1800, 1]],
    head: [[0, {}], [250, {}], [700, WHENUA], [1450, WHENUA], [1800, {}]],
  },
  // Stands to attention: chin up at once, a steady light, and at ease again.
  jaller: {
    ms: 1100,
    light: [[0, 1], [120, 1.7, "ease-out"], [800, 1.7], [1100, 1]],
    head: [[0, {}], [120, { y: -2 }, "ease-out"], [800, { y: -2 }], [1100, {}]],
  },
  // Practicing: two strokes of the paddle, and she glides out of the second.
  maku: {
    ms: 1500,
    light: [[0, 1], [250, 1.6], [500, 1.1], [750, 1.9], [1500, 1]],
    head: [[0, {}], [250, MAKU], [500, MAKU_BETWEEN], [750, MAKU], [1500, {}]],
  },
  // Gone before you've seen him go. Then he comes back slowly, in case you missed it.
  onepu: {
    ms: 1050,
    light: [[0, 1], [70, 2, "ease-out"], [260, 1.4], [1050, 1]],
    head: [[0, {}], [70, ONEPU, "ease-out"], [260, ONEPU], [1050, {}]],
  },
};

/** With reduced motion, from anyone. */
export const CALM_TAP: FaceTap = { ms: 1400, light: [[0, 1], [600, 1.6], [1400, 1]] };

// It turns on its neck, below the face.
const at = ({ x = 0, y = 0, turn = 0 }: HeadPose) =>
  `translate(${x}%, ${y + 38}%) rotate(${turn}deg) translateY(-38%)`;

// Wide of the box, so that it doesn't cut the glow. The eye that winks is the one that shows
// through the Akaku.
const BOTH_EYES = "inset(-50% -50% -50% -50%)";
const ONE_EYE = "inset(-50% 50% -50% -50%)";

/** The same as keyframes for `Element.animate`, for each part of the picture. */
export function faceFrames(character: CharacterId, calm: boolean) {
  const { ms, light, head, wink } = calm ? CALM_TAP : FACE_TAPS[character];
  const frames = <T>(steps: readonly Step<T>[], look: (to: T) => Keyframe): Keyframe[] =>
    steps.map(([when, to], i) => ({
      offset: when / ms,
      // A keyframe says how the next one is reached.
      easing: steps[i + 1]?.[2] ?? "ease-in-out",
      ...look(to),
    }));
  return {
    ms,
    eyes: frames(light, (level) => ({ opacity: Math.min(1, level) })),
    flash: frames(light, (level) => ({ opacity: Math.max(0, level - 1) })),
    head: head ? frames(head, (pose) => ({ transform: at(pose) })) : null,
    wink: wink
      ? [0, ...wink, ms].map((when, i) => ({
          offset: when / ms,
          easing: "step-end",
          clipPath: i === 1 ? ONE_EYE : BOTH_EYES,
        }))
      : null,
  };
}
