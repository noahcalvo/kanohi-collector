import { maskColorKey, maskColorSlug } from "../../lib/colors";

/** A mask's picture in a color, or in gray if the color is missing or unknown. */
export function maskImageUrl(maskId: string, color?: string | null): string {
  return `/masks/${maskId}/${maskColorSlug(maskColorKey(color))}.png`;
}

function loadImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Failed to load ${url}`));
    image.src = url;
  });
}

/**
 * Resolves once every image has loaded or failed, or after `timeoutMs`.
 * Never rejects: missing art must not hold up whatever is waiting for it.
 */
export async function preloadImages(
  urls: string[],
  opts: { timeoutMs?: number; load?: (url: string) => Promise<void> } = {},
): Promise<void> {
  const { timeoutMs = 1500, load = loadImage } = opts;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, timeoutMs);
  });
  const settled = Promise.allSettled(Array.from(new Set(urls), (url) => load(url)));

  await Promise.race([settled, timeout]);
  clearTimeout(timer);
}
