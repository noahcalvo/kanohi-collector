import { describe, expect, it, vi } from "vitest";
import { restoreFocus } from "../app/lib/returnFocus";

// A page whose focus moves to whichever control has focus() called on it.
function page() {
  const doc = { body: null as unknown, activeElement: null as unknown };
  const control = (opts: { isConnected?: boolean; disabled?: boolean } = {}) => {
    const el = {
      isConnected: opts.isConnected ?? true,
      focus: vi.fn(() => {
        if (!opts.disabled) doc.activeElement = el;
      }),
    };
    return el;
  };
  const body = { isConnected: true, focus: vi.fn() };
  doc.body = body;
  doc.activeElement = body;
  return { doc, body, control };
}

describe("restoreFocus", () => {
  it("returns focus to the opener", () => {
    const { doc, control } = page();
    const opener = control();
    const fallback = control();

    restoreFocus(opener, fallback, doc);

    expect(doc.activeElement).toBe(opener);
    expect(fallback.focus).not.toHaveBeenCalled();
  });

  it.each([{ isConnected: false }, { disabled: true }])(
    "uses the fallback when the opener can't take focus (%o)",
    (opts) => {
      const { doc, control } = page();
      const fallback = control();

      restoreFocus(control(opts), fallback, doc);

      expect(doc.activeElement).toBe(fallback);
    },
  );

  it("uses the fallback when nothing had focus, as after a click in Safari", () => {
    const { doc, body, control } = page();
    const fallback = control();

    restoreFocus(body, fallback, doc);

    expect(doc.activeElement).toBe(fallback);
  });

  it("does nothing without an opener or fallback", () => {
    const { doc, body } = page();

    restoreFocus(null, undefined, doc);

    expect(doc.activeElement).toBe(body);
  });
});
