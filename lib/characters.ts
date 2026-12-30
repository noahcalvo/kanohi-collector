/** The characters of a text as a reader sees them: an emoji made of several stays whole. */
export function charactersOf(text: string): string[] {
  // Older browsers don't have it, and can still tell the halves of an emoji from the whole.
  if (typeof Intl.Segmenter !== "function") return Array.from(text);
  return Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment);
}
