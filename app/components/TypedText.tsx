import type { RefObject } from "react";

/**
 * A text with only its first letters showing. The rest keeps its place, so no word ever jumps
 * to the next line, and a screen reader can read all of it from the start.
 */
export function TypedText({
  text,
  count,
  edgeRef,
}: {
  text: string;
  count: number;
  /** Sits right behind the last letter that shows. */
  edgeRef?: RefObject<HTMLSpanElement>;
}) {
  return (
    <>
      {text.slice(0, count)}
      {edgeRef && <span ref={edgeRef} />}
      {count < text.length && <span className="opacity-0">{text.slice(count)}</span>}
    </>
  );
}
