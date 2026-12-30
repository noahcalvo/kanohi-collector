/** A small picture for a word that people may only half remember. */
export interface Picture {
  name: PictureName;
  src: string;
  // The words are next to it.
  alt: "";
}

const SOURCES = {
  "koli-ball": "/story/koli-ball.png",
  rahi: "/story/rahi.png",
  "rahi-in-a-mask": "/story/rahi-in-a-mask.png",
  carving: "/story/carving.png",
  island: "/story/island.png",
  crab: "/crab/crab.png",
  // OLD_MASK. It's drawn faded, see StoryPicture.
  "old-mask": "/masks/6/perriwinkle.png",
};
export type PictureName = keyof typeof SOURCES;

/** Only where a line leans on the word. */
const NEXT_TO: Record<string, PictureName> = {
  "level:7:7": "koli-ball",
  "level:10:7": "koli-ball",
  "level:11:6": "koli-ball",
  "level:12:7": "koli-ball",
  "level:7:5": "rahi",
  "level:8:7": "rahi",
  "level:9:7": "rahi",
  "level:10:5": "rahi",
  "level:10:10": "rahi-in-a-mask",
  "level:8:8": "carving",
  "level:3:5": "island",
  "level:6:5": "crab",
  "level:8:10": "crab",
  "level:5:5": "old-mask",
  "memory:new-move": "koli-ball",
};

export function pictureFor(key: string): Picture | null {
  const name = NEXT_TO[key];
  return name ? { name, src: SOURCES[name], alt: "" } : null;
}
