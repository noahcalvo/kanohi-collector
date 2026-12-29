/** A passage of the story, in as many paragraphs as it was written in. */
export function Passage({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={`space-y-3 leading-relaxed text-slate-800 text-pretty ${className}`}>
      {text.split("\n\n").map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}
