const HEART = "M1 0h2v1h1v-1h2v1h1v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-2h1z";

/**
 * Marks a favorite mask. Only a picture, so say it in words too. The white edge is for the red
 * masks. `empty` is only its outline.
 */
export function FavoriteHeart({
  empty = false,
  className = "",
}: {
  empty?: boolean;
  /** Its width and place. */
  className?: string;
}) {
  return (
    <svg aria-hidden="true" viewBox="-1 -1 9 8" shapeRendering="crispEdges" className={className}>
      <path d={HEART} fill="#fff" stroke={empty ? "#64748b" : "#fff"} strokeWidth={empty ? 1 : 2} />
      {!empty && (
        <>
          <path d={HEART} fill="#e23b57" />
          <path d="M1 1h1v1h-1z" fill="#ffb3c0" />
        </>
      )}
    </svg>
  );
}
