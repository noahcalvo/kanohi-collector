type Styles<Name extends string> = { style: Record<Name, string> };

interface Page {
  scrollY: number;
  innerWidth: number;
  scrollTo(x: number, y: number): void;
  document: {
    body: Styles<"overflow" | "position" | "top" | "width" | "paddingRight"> & { offsetWidth: number };
    documentElement: Styles<"overflow" | "scrollbarGutter"> & { clientWidth: number };
  };
}

/**
 * Makes a function that stops the page from scrolling, and returns one that lets go of it again.
 * Dialogs can overlap and close in any order: the page only moves again, from exactly where it
 * was, once every one of them has let go.
 */
export function createScrollLock(getPage: () => Page): () => () => void {
  let holders = 0;
  let restore = () => {};

  return () => {
    holders += 1;
    if (holders === 1) restore = holdStill(getPage());

    let released = false;
    return () => {
      if (released) return;
      released = true;
      holders -= 1;
      if (holders === 0) restore();
    };
  };
}

function holdStill(page: Page): () => void {
  const { body, documentElement: html } = page.document;
  const { scrollY } = page;
  const width = html.clientWidth;
  const { overflow, position, top, width: bodyWidth, paddingRight } = body.style;
  const before = { overflow, position, top, width: bodyWidth, paddingRight };
  const htmlBefore = { overflow: html.style.overflow, scrollbarGutter: html.style.scrollbarGutter };

  // iOS scrolls the page under a dialog whatever its overflow says, unless the body is fixed.
  body.style.position = "fixed";
  body.style.top = `${-scrollY}px`;
  body.style.width = "100%";
  body.style.overflow = "hidden";
  // Keeps the scrollbar's room, or everything would move sideways as it goes.
  if (page.innerWidth > width) html.style.scrollbarGutter = "stable";
  html.style.overflow = "hidden";
  // Where the browser doesn't know how to keep it. Not by html's own width, which counts that room.
  const gained = body.offsetWidth - width;
  if (gained > 0) body.style.paddingRight = `${gained}px`;

  return () => {
    Object.assign(html.style, htmlBefore);
    Object.assign(body.style, before);
    page.scrollTo(0, scrollY);
  };
}
