/** An on/off setting that this device remembers. */
export function createStoredSwitch({
  key,
  byDefault,
  storage,
}: {
  key: string;
  byDefault: boolean;
  /** Reading `window.localStorage` can itself throw, so it is asked for late. */
  storage: () => Pick<Storage, "getItem" | "setItem">;
}) {
  const listeners = new Set<() => void>();
  let on: boolean | null = null;

  // Also when it can't be stored.
  let chosen = false;

  function readStored(): boolean {
    try {
      const stored = storage().getItem(key);
      return stored === null ? byDefault : stored === "on";
    } catch {
      return byDefault;
    }
  }

  function isOn(): boolean {
    on ??= readStored();
    return on;
  }

  function change(next: boolean): boolean {
    if (next === isOn()) return false;
    on = next;
    listeners.forEach((listener) => listener());
    return true;
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    isOn,
    /** Whether anyone ever changed it on this device. */
    isChosen(): boolean {
      try {
        return chosen || storage().getItem(key) !== null;
      } catch {
        return chosen;
      }
    },
    /** False if it was like that already. */
    set(next: boolean): boolean {
      if (!change(next)) return false;
      chosen = true;
      try {
        storage().setItem(key, next ? "on" : "off");
      } catch {
        // It still works for this visit.
      }
      return true;
    },
    /** Another tab may have changed it. False if it's still the same. */
    syncFromStorage: () => change(readStored()),
  };
}
