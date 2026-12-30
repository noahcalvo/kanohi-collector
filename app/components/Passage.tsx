import { lettersOfEach } from "../lib/typing";
import { TypedText } from "./TypedText";

/** A passage of the story, in as many paragraphs as it was written in. */
export function Passage({
  text,
  count = Infinity,
  className = "",
}: {
  text: string;
  /** How many letters show, with a new paragraph as one of them. All if left out. */
  count?: number;
  className?: string;
}) {
  const paragraphs = text.split("\n\n");
  const { counts } = lettersOfEach(paragraphs, count);
  return (
    <div className={`space-y-3 leading-relaxed text-slate-800 text-pretty ${className}`}>
      {paragraphs.map((paragraph, i) => (
        <p key={paragraph}>
          <TypedText text={paragraph} count={counts[i]} />
        </p>
      ))}
    </div>
  );
}
