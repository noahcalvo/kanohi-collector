// Word for word from docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story.md.

export interface TutorialSlide {
  paragraphs: string[];
  /** The first paragraph stays on its own until the player goes on. */
  firstAlone?: boolean;
  /** Makuta's eyes open in the dark once these words are typed. */
  eyesAfter?: string;
}

export type DeckName = "prologue" | "beach";

export const DECKS: Record<DeckName, readonly TutorialSlide[]> = {
  // The legend, white on black.
  prologue: [
    {
      paragraphs: [
        `In 2001, LEGO introduced BIONICLE. Its story would span comics, games, books and films.`,
        `For some, it began with the rattle of a plastic canister.`,
      ],
    },
    {
      firstAlone: true,
      eyesAfter: `But his brother, Makuta, grew jealous`,
      paragraphs: [
        `In the time before time...`,
        `The Great Spirit Mata Nui watched over a people known as the Matoran. In his honor, they gave their island his name.`,
        `But his brother, Makuta, grew jealous and cast him into a deep sleep.`,
      ],
    },
    {
      paragraphs: [
        `For a thousand years, the Matoran waited.`,
        `The Turaga, elders of the six villages, spoke of a prophecy. Six heroes would come from across the sea to awaken the Great Spirit.`,
        `They called them Toa.`,
      ],
    },
    {
      paragraphs: [
        `One by one, six canisters washed ashore.`,
        `The Toa set out across the island in search of the Kanohi, the Masks of Power.`,
        `The tide came in again.`,
      ],
    },
  ],
  // And then you.
  beach: [
    {
      paragraphs: [
        `Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: scuffed, pale blue, and yours. You're fairly sure.`,
        `Mist hides the rest of the island. Beyond the reef, a small fishing boat drifts in and out of view.`,
      ],
    },
    {
      paragraphs: [
        `The first stone sinks. The second skips twice.`,
        `The third skips eleven times, all the way out to the reef.`,
        `You turn to see who saw.`,
      ],
    },
    {
      paragraphs: [
        `The water is warm around your ankles. A line of white shells starts here in the shallows and leads up the beach, into the trees.`,
        `You pick one up. It has a little hole drilled through it. So does the next one.`,
      ],
    },
    {
      paragraphs: [
        `Just inside the trees, six masks rest in the crook of an enormous root. Someone has been very careful to keep them out of the rain.`,
        `Kanohi. You know the word for them.`,
      ],
    },
  ],
};
