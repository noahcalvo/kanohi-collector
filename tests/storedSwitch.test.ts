import { describe, expect, it, vi } from "vitest";
import { createStoredSwitch } from "../app/lib/storedSwitch";

const KEY = "kc_test";

function setup({ stored = null as string | null, byDefault = true, blocked = false } = {}) {
  const values = new Map<string, string>(stored === null ? [] : [[KEY, stored]]);
  const storage = () => {
    // As the browser does it: just asking for the storage throws.
    if (blocked) throw new Error("blocked");
    return {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value),
    };
  };
  const setting = createStoredSwitch({ key: KEY, byDefault, storage });
  const listener = vi.fn();
  setting.subscribe(listener);
  return { setting, values, listener };
}

describe("a remembered switch", () => {
  it("starts at its default, and stores nothing by itself", () => {
    const on = setup({ byDefault: true });
    expect(on.setting.isOn()).toBe(true);
    expect(on.values.size).toBe(0);
    expect(setup({ byDefault: false }).setting.isOn()).toBe(false);
  });

  it("goes by what was stored, whatever the default", () => {
    expect(setup({ byDefault: true, stored: "off" }).setting.isOn()).toBe(false);
    expect(setup({ byDefault: false, stored: "on" }).setting.isOn()).toBe(true);
  });

  it("stores a change, and tells of it once", () => {
    const { setting, values, listener } = setup();
    expect(setting.set(false)).toBe(true);
    expect(setting.set(false)).toBe(false);
    expect(setting.isOn()).toBe(false);
    expect(values.get(KEY)).toBe("off");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("still works for this visit when storage is blocked", () => {
    const { setting } = setup({ blocked: true });
    expect(setting.isOn()).toBe(true);
    expect(setting.set(false)).toBe(true);
    expect(setting.isOn()).toBe(false);
  });

  it("follows a change in another tab, and goes back to the default once cleared", () => {
    const { setting, values, listener } = setup();
    expect(setting.isOn()).toBe(true);
    values.set(KEY, "off");
    expect(setting.syncFromStorage()).toBe(true);
    expect(setting.isOn()).toBe(false);
    expect(setting.syncFromStorage()).toBe(false);
    values.clear();
    expect(setting.syncFromStorage()).toBe(true);
    expect(setting.isOn()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
