import type { TutorialStep } from "./constants";

export type TutorialCopyBlock = {
  heading: string;
  subheading?: string;
  finalCta?: string;
  slides?: Array<{
    /** Without a quote, the text tells the story itself. */
    quote?: string;
    source?: string;
    body?: string;
    imagesrc?: string;
    imageDescription?: string;
    imageFill?: boolean;
  }>;
};

export const TUTORIAL_COPY: Record<
  Extract<TutorialStep, "INTRO_BIONICLE" | "INTRO_MASKS_PURPOSE">,
  TutorialCopyBlock
> = {
  INTRO_BIONICLE: {
    heading: "Welcome to Mata Nui",
    subheading: "BIONICLE: origins, in brief",
    finalCta: "Learn about mask powers",
    slides: [
      {
        body: "<p>Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: scuffed, pale blue, and yours. You're fairly sure.</p><p>Mist hides the rest of the island. Somewhere inside it, someone is calling.</p>",
      },
      {
        quote:
          "In the time before time, the Great Spirit descended from the heavens.",
        source: "Bionicle: Mask of Light",
        body: "BIONICLE launched in 2001, saving the LEGO Group from financial ruin.",
      },
      {
        quote:
          "May the heart of Metru Nui live forever, for this is the island of Mata Nui, named in honor of the Great Spirit.",
        source: "Turaga Vakama, BIONICLE 2: Legends of Metru Nui",
        body: "The story told of an island paradise.",
      },
      {
        quote: "I am Whenua, Turaga of this village. Welcome, Toa Onua.",
        source: "Turaga Whenua, BIONICLE Chronicles #1: Tale of the Toa",
        body: "Elemental warriors called Toa washed onto the shore, sent to protect the island from evil.<br>Turaga, the elders of the island clans, knew their arrival was destined.",
      },
    ],
  },

  INTRO_MASKS_PURPOSE: {
    heading: "More than armor",
    subheading: "Kanohi: the keys to power",
    finalCta: "Choose your mask",
    slides: [
      {
        quote:
          "Each of us will tell a tale of the Toa's search for the Kanohi Nuva.",
        source: "Turaga Vakama, BIONICLE Chronicles #4: Tales of the Masks",
        body: "Masks known as Kanohi provide buffs in this game.",
        imagesrc: "/tutorial/colorless-mask.png",
        imageDescription:
          "<h2>Kanohi Hau</h2><p>The Great Mask of Shielding, when equipped allows for larger storage of unopened mask packs.</p>",
      },
      {
        quote: "A Turaga carries wisdom, not strength.",
        source: "BIONICLE 4: Tales of the Masks",
        body: "<p>You won't be alone for long. Everyone who joins you wears a mask of their own.</p><ul><li><b>You</b> wear any mask.</li><li><b>Toa</b> wear Rares in their color.</li><li><b>Turaga</b> wear Commons in their color.</li></ul><p>Find more masks in someone's color, and they'll trust you with their full power.</p>",
      },
      {
        quote: "The new Kanohi looked gray and lifeless, lying in the snow.",
        source: "BIONICLE Chronicles #1: Tale of the Toa",
        body: "Masks are discovered in a neutral, gray color. Bionicles change the color of the mask they wear.",
        imagesrc: "/tutorial/colored-hau.png",
        imageFill: true,
        imageDescription:
          "There are six colors to collect for most common and rare masks.",
      },
      {
        quote:
          "Now it's time for you to make new legends. For that is the way of the Bionicle.",
        source: "Turaga Vakama, BIONICLE 3: Web of Shadows",
      },
    ],
  },
};
