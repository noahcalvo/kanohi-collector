import { EyeLight, Head } from "./Head";

/** A head with no mask on, for an empty slot. */
export function NakedHead() {
  // Same box as HeroImage, so an empty slot lines up with a filled one.
  return (
    <div className="relative isolate h-28 w-28 md:h-32 md:w-32">
      <Head />
      <EyeLight />
    </div>
  );
}
