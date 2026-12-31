"use client";

import { useEffect, useState, type RefObject } from "react";

/**
 * True from the first time half of an element is on screen. Pass `looking` as false while
 * something covers the page, which the browser doesn't count as hiding it.
 */
export function useSeen(ref: RefObject<Element>, looking = true): boolean {
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !looking) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        setSeen(true);
        observer.disconnect();
      },
      { threshold: 0.5 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, looking]);

  return seen;
}
