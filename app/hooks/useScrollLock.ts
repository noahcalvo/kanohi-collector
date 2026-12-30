"use client";

import { useLayoutEffect } from "react";
import { createScrollLock } from "../lib/scrollLock";

const lockScroll = createScrollLock(() => window);

/** While `locked`, the page behind a dialog can't scroll. Any number of dialogs can ask for it at once. */
export function useScrollLock(locked: boolean) {
  // During the commit, so the page is back in its place before focus returns or a new page opens.
  useLayoutEffect(() => (locked ? lockScroll() : undefined), [locked]);
}
