import type { DependencyList, ReactElement, ReactNode } from "react";

// Runs one component with its real hooks, without a page: what it renders stays a tree of
// elements, whose props can be read and called. Its children aren't run. A test file uses it with
// vi.mock("react", ...), so nothing of react can be imported here but its types.

interface Effect {
  deps?: DependencyList;
  run: () => void | (() => void);
  stop?: void | (() => void);
  due: boolean;
}
interface Instance {
  cells: unknown[];
  at: number;
  stale: boolean;
}
let current: Instance | null = null;

function cell<T>(make: () => T): T {
  const own = current!;
  const at = own.at++;
  if (at === own.cells.length) own.cells.push(make());
  return own.cells[at] as T;
}
const changed = (a?: DependencyList, b?: DependencyList) =>
  !a || !b || a.length !== b.length || a.some((value, i) => !Object.is(value, b[i]));

function useMemo<T>(make: () => T, deps?: DependencyList): T {
  const memo = cell<{ deps?: DependencyList; value?: T; made?: true }>(() => ({}));
  if (!memo.made || changed(memo.deps, deps)) Object.assign(memo, { deps, value: make(), made: true });
  return memo.value as T;
}
function useEffect(run: Effect["run"], deps?: DependencyList) {
  const effect = cell<Effect>(() => ({ run, due: true }));
  if (effect.due || changed(effect.deps, deps)) Object.assign(effect, { run, deps, due: true });
}
function useState<T>(first: T | (() => T)) {
  const own = current!;
  const state = cell(() => {
    const made = {
      value: typeof first === "function" ? (first as () => T)() : first,
      set: (next: T | ((value: T) => T)) => {
        const value = typeof next === "function" ? (next as (value: T) => T)(made.value) : next;
        if (!Object.is(value, made.value)) own.stale = true;
        made.value = value;
      },
    };
    return made;
  });
  return [state.value, state.set] as const;
}
function useReducer<T, A>(reduce: (value: T, action: A) => T, first: T, make?: (first: T) => T) {
  const [value, set] = useState(() => (make ? make(first) : first));
  return [value, useMemo(() => (action: A) => set((now) => reduce(now, action)), [])] as const;
}
let ids = 0;

export const hooks = {
  useMemo,
  useEffect,
  useLayoutEffect: useEffect,
  useCallback: <T>(fn: T, deps?: DependencyList) => useMemo(() => fn, deps),
  useRef: <T>(value: T) => cell(() => ({ current: value })),
  useId: () => cell(() => `id${ids++}`),
  useContext: (context: { _currentValue: unknown }) => context._currentValue,
  useSyncExternalStore: <T>(_: unknown, read: () => T) => read(),
  useState,
  useReducer,
};

type Props = Record<string, any>;
const isEffect = (value: unknown): value is Effect =>
  typeof value === "object" && value !== null && "due" in value && "run" in value;

/** `attach` gives a stand-in for each element that has a ref, as a page would. */
export function run<P>(
  Component: (props: P) => ReactNode,
  props: P,
  attach: (element: ReactElement<Props>) => unknown = () => null,
) {
  const own: Instance = { cells: [], at: 0, stale: true };
  let tree: ReactNode = null;
  let refs: { current: unknown }[] = [];

  const list = (node: ReactNode): ReactElement<Props>[] => {
    if (Array.isArray(node)) {
      return node.reduce<ReactElement<Props>[]>((all, child) => [...all, ...list(child)], []);
    }
    if (typeof node !== "object" || node === null || !("props" in node)) return [];
    const element = node as ReactElement<Props>;
    return [element, ...list(element.props.children)];
  };
  /** Renders until nothing changes anymore, with the effects in between. */
  const settle = () => {
    for (let i = 0; own.stale; i += 1) {
      if (i > 50) throw new Error("It never stops rendering");
      own.stale = false;
      own.at = 0;
      current = own;
      tree = Component(props);
      current = null;
      refs.forEach((ref) => (ref.current = null));
      const held = list(tree).filter((element) => typeof (element as Props).ref === "object" && (element as Props).ref);
      refs = held.map((element) => (element as Props).ref);
      held.forEach((element) => ((element as Props).ref.current = attach(element)));
      const due = own.cells.filter(isEffect).filter((effect) => effect.due);
      due.forEach((effect) => effect.stop?.());
      due.forEach((effect) => Object.assign(effect, { due: false, stop: effect.run() }));
    }
  };
  settle();

  return {
    all: (type: unknown) => (settle(), list(tree).filter((element) => element.type === type)),
    /** The props of the only one, or null. */
    find(type: unknown): Props | null {
      const found = this.all(type);
      if (found.length > 1) throw new Error("There's more than one");
      return found[0]?.props ?? null;
    },
    /** Lets answers come in. */
    async wait() {
      for (let i = 0; i < 10; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        settle();
      }
    },
    stop: () => own.cells.filter(isEffect).forEach((effect) => effect.stop?.()),
  };
}
