"use client";

import { useEffect } from "react";

// The app's page colour, for the root background and the browser's own chrome.
const PAGE_COLOR = "#f8fafc";

/** While `open`, a dialog has the whole screen: the page behind it can't scroll or show through. */
export function useFullScreen(open: boolean) {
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

    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyWidth = body.style.width;
    const prevBodyPaddingRight = body.style.paddingRight;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyBackgroundColor = body.style.backgroundColor;
    const prevHtmlBackgroundColor = html.style.backgroundColor;

    const scrollY = window.scrollY;
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    // Prevent background scroll (including iOS overscroll) while the modal is open.
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";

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

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.width = prevBodyWidth;
      body.style.paddingRight = prevBodyPaddingRight;
      body.style.backgroundColor = prevBodyBackgroundColor;
      html.style.backgroundColor = prevHtmlBackgroundColor;

      if (hadThemeMeta) {
        if (prevThemeColor == null) metaEl.removeAttribute("content");
        else metaEl.setAttribute("content", prevThemeColor);
      } else {
        metaEl.remove();
      }

      window.scrollTo(0, scrollY);
    };
  }, [open]);
}
