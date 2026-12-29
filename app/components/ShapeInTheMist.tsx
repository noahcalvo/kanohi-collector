import { headShapeStyle } from "./Head";

/** Someone you haven't met. It's the same shape for everyone, so it can't say who. */
export function ShapeInTheMist() {
  return (
    <span className="relative block aspect-square w-full">
      <span
        className="absolute inset-[6%] bg-gradient-to-b from-slate-300 via-slate-200 to-transparent opacity-80 blur-[1.5px]"
        style={headShapeStyle}
      />
      <span className="absolute inset-x-[-10%] bottom-0 h-3/5 bg-[radial-gradient(closest-side,rgb(255_255_255/0.9),transparent)]" />
    </span>
  );
}
