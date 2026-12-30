"use client";

import { useEffect } from "react";
import { useScrollLock } from "./useScrollLock";

// The app's page colour, for the root background and the browser's own chrome.
const PAGE_COLOR = "#f8fafc";

/** While `open`, a dialog has the whole screen: the page behind it can't scroll or show through. */
export function useFullScreen(open: boolean) {
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;

    const body = document.body;
    const html = document.documentElement;

    const themeMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    const hadThemeMeta = Boolean(themeMeta);
    const metaEl = themeMeta ?? document.createElement("meta");
    const prevThemeColor = metaEl.getAttribute("content");

    const prevBodyBackgroundColor = body.style.backgroundColor;
    const prevHtmlBackgroundColor = html.style.backgroundColor;

    // iOS (especially standalone/black-translucent) can show the underlying page
    // behind the dynamic island/status bar. Force the root background + theme-color
    // to the page colour while the modal is open.
    html.style.backgroundColor = PAGE_COLOR;
    body.style.backgroundColor = PAGE_COLOR;
    if (!hadThemeMeta) {
      metaEl.setAttribute("name", "theme-color");
      document.head.appendChild(metaEl);
    }
    metaEl.setAttribute("content", PAGE_COLOR);

    return () => {
      body.style.backgroundColor = prevBodyBackgroundColor;
      html.style.backgroundColor = prevHtmlBackgroundColor;

      if (hadThemeMeta) {
        if (prevThemeColor == null) metaEl.removeAttribute("content");
        else metaEl.setAttribute("content", prevThemeColor);
      } else {
        metaEl.remove();
      }
    };
  }, [open]);
}
