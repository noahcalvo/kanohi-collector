import Image from "next/image";

// 32 pixels across, so at three times that each of them is the same size.
const SIZES = {
  xs: { px: 20, className: "h-5 w-5 shrink-0" },
  lg: { px: 96, className: "h-24 w-24 shrink-0 [image-rendering:pixelated]" },
};

/**
 * The crab. It has no name until Naming day (`lib/story/naming.ts`), and the words next to it
 * say what it's up to.
 */
export function Crab({
  size,
  className = "",
  inFirstFrame = false,
}: {
  size: keyof typeof SIZES;
  className?: string;
  /** Shows a picture that's already loaded at once, with no blank before it. */
  inFirstFrame?: boolean;
}) {
  const { px, className: box } = SIZES[size];
  return (
    <Image
      src="/crab/crab.png"
      alt=""
      width={px}
      height={px}
      unoptimized
      draggable={false}
      {...(inFirstFrame && { loading: "eager", decoding: "sync" })}
      className={`${box} ${className}`}
    />
  );
}
