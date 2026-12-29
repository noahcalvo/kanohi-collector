import { character } from "../company/cast";
import type { CharacterId, LessonId, StoryEntry } from "../types";

/** What the game explains once each, next to the thing it's about. In no particular order. */
export const LESSONS: readonly LessonId[] = [
  "packs",
  "powers",
  "wearer",
  "colors",
  "leveling",
  "trust",
];

/** Saved when the tutorial ends. Whoever finished it before there were lessons knows the game. */
export const LESSONS_BEGIN = "lessons:begin";

export const lessonKey = (id: LessonId) => `lesson:${id}`;
const LESSON_KEYS = LESSONS.map(lessonKey);

export function isLessonKey(key: string): boolean {
  return LESSON_KEYS.includes(key);
}

/** The lessons that haven't been on screen yet. */
export function waitingLessons(entries: StoryEntry[]): LessonId[] {
  const saved = (key: string) => entries.some((entry) => entry.key === key);
  return saved(LESSONS_BEGIN) ? LESSONS.filter((id) => !saved(lessonKey(id))) : [];
}

// Word for word from docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story.md.
export const lessonText = {
  packs: (capacity: number) =>
    `Packs arrive even while you're away. You have room for ${capacity} packs.`,
  powers: "A mask's power helps your whole company while someone wears it.",
  wearer: "Choose who wears this mask. You can change your mind later.",
  wearerOnCard: "Choose a mask for this character. You can change it later.",
  wearerOnYours: "You can wear any mask you've collected.",
  colors:
    "A new color can bring someone to your company. Toa wear Rares in their color. Turaga wear Commons in theirs.",
  leveling: "Finding a mask again gives it protodermis. Fill the bar to raise its level.",
  trust: (id: CharacterId) =>
    `You've earned ${character(id).name}'s trust. Every mask they can wear now gives full power.`,
};
