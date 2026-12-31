"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface Screen {
  /** Gives the server's data to the page that's already open. Null if none is. */
  take: ((data: object) => void) | null;
  hold: (data: object) => void;
  render: (data: object) => ReactNode;
}
const ScreenContext = createContext<Screen | null>(null);

// Back and forward hand a page the very data it had before, which is older than what's held.
const usedBefore = new WeakSet<object>();

/**
 * Goes around the children of a page's layout.tsx, which Next prefetches. The page opens at once
 * with data this tab already has, if it has any, and takes the server's when that comes. It stays
 * the same page then: nothing open in it closes. See docs/CACHE_STRATEGY.md.
 */
export function createScreen<T extends object>({
  held,
  hold,
  render,
}: {
  /** What this tab has for the page, or null to wait for the server. */
  held: () => T | null;
  /** Keeps the server's data for the next page. */
  hold: (data: T) => void;
  render: (data: T) => ReactNode;
}) {
  return function PageScreen({ children }: { children: ReactNode }) {
    // Null on the server and on a full load, so there the page comes as always.
    const [data, setData] = useState(held);
    const take = useCallback((next: object) => setData(next as T), []);
    const open = data !== null;
    const screen = useMemo(
      () => ({ take: open ? take : null, hold, render }) as Screen,
      [open, take],
    );
    return (
      <>
        {data && render(data)}
        <ScreenContext.Provider value={screen}>{children}</ScreenContext.Provider>
      </>
    );
  };
}

/**
 * All that a page.tsx returns: its data, for the screen in its layout. It doesn't import that
 * screen, as code used by both would be loaded on every page.
 */
export function PageData<T extends object>({ data }: { data: T }) {
  const { take, hold, render } = useContext(ScreenContext)!;
  useEffect(() => {
    if (usedBefore.has(data)) return;
    usedBefore.add(data);
    hold(data);
    take?.(data);
  }, [data, hold, take]);
  return take ? null : <>{render(data)}</>;
}

/** Placeholders, unless the page is already open. */
export function WhileLoading({ children }: { children: ReactNode }) {
  return useContext(ScreenContext)?.take ? null : <>{children}</>;
}
