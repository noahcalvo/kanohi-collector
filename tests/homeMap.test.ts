import { readFileSync } from "node:fs";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Company } from "../app/components/Company";
import { CrabCard } from "../app/components/CrabCard";
import { Destination } from "../app/components/Destination";
import { HomeClient } from "../app/components/HomeClient";
import { InlineNotice } from "../app/components/InlineNotice";
import { IslandButton } from "../app/components/IslandButton";
import { IslandMap, IslandPlaces } from "../app/components/IslandMap";
import { PackArea } from "../app/components/PackArea";
import { NotSaved } from "../app/components/RegionCard";
import { SceneQueue } from "../app/components/SceneQueue";
import { latestChange } from "../app/lib/savedChanges";
import type { ExploringState } from "../app/hooks/useExploring";
import { CANT_EXPLORE, LOOK_WAITING } from "../lib/clientConstants";
import { mePayload, packStatus } from "../lib/engine";
import { REGIONS } from "../lib/exploration/regions";
import { CANT_EXPLORE_LINE, LOOK_WAITING_LINE } from "../lib/exploration/words";
import { syncStory } from "../lib/story/sync";
import type { MePayload, Scene } from "../lib/types";
import { villager } from "./explorers";
import { PACK, PLAYER, playerWith } from "./fakePlayer";
import { run } from "./runComponent";

vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  ...(await import("./runComponent")).hooks,
}));

// It only changes how the page behind it looks.
vi.mock("../app/hooks/useFullScreen", () => ({ useFullScreen: () => {} }));

// As much of a page as focus and keys need.
class Control {
  isConnected = true;
  constructor(readonly name: string) {}
  focus() {
    if (this.isConnected) page.activeElement = this;
  }
  closest() {
    return null;
  }
}
const body = new Control("body");
const page = Object.assign(new EventTarget(), {
  body, activeElement: body, cookie: "", visibilityState: "visible", documentElement: { style: {} },
});
const packArea = new Control("pack");

/** What the server answers, by method and path. */
let answers: Record<string, () => Response | Promise<Response>>;
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json" } });
const refuse = (code: string, error: string) => () => json({ error, code }, 409);

let fresh: { me: MePayload; status: Awaited<ReturnType<typeof packStatus>> };
let stop = () => {};

beforeEach(async () => {
  page.activeElement = body;
  packArea.isConnected = true;
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", Object.assign(new EventTarget(), {
    document: page,
    matchMedia: () => Object.assign(new EventTarget(), { matches: false }),
  }));
  vi.stubGlobal("HTMLElement", Control);
  answers = {};
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    const answer = answers[`${init?.method ?? "GET"} ${String(path).split("?")[0]}`];
    return answer ? answer() : json({ error: "not here" }, 500);
  });

  const store = await playerWith(villager("ga", ["3"]), 1);
  await syncStory(PLAYER, store);
  const me = JSON.parse(JSON.stringify(await mePayload(true, PLAYER, store))) as MePayload;
  fresh = {
    me: { ...me, scenes: [], lessons: [], soundAwarded: true, gifts: { waiting: [], opened: 1 }, exploration: { region: "ga" } },
    status: await packStatus(true, PLAYER, PACK, store),
  };
});
afterEach(() => {
  stop();
  vi.unstubAllGlobals();
});

function home(over: Partial<MePayload> = {}) {
  const me = { ...fresh.me, ...over };
  answers["GET /api/me"] ??= () => json(me);
  const props = { initialStatus: fresh.status, initialMe: me, requestedAfter: latestChange() ?? undefined, isGuest: false };
  const shown = run(HomeClient, props, ({ type }: ReactElement) =>
    type === IslandButton ? new Control("map button") : new Control("other"),
  );
  stop = shown.stop;
  shown.find(PackArea)!.areaRef.current = packArea;
  const exploring = (): ExploringState => shown.find(IslandMap)!.exploring;
  return {
    ...shown,
    me,
    exploring,
    openMap: () => shown.find(IslandButton)!.onClick({}),
    region: () => shown.find(Destination)!.region?.key ?? null,
  };
}
const ally: Scene = { kind: "ally", keys: ["ally:onua"], characters: ["onua"] };
const arrival: Scene = { kind: "arrival", keys: ["joined:tahu"], characters: ["tahu"] };

describe("the map on Home", () => {
  it("is offered once the last alliance scene is over, and not before", async () => {
    const shown = home({ scenes: [ally] });
    expect(shown.find(SceneQueue)!.scene).toEqual(ally);
    expect(shown.find(IslandButton)).toBeNull();
    expect(shown.find(Destination)).toBeNull();
    shown.find(SceneQueue)!.onDone();
    expect(shown.find(IslandButton)).not.toBeNull();
    expect(shown.region()).toBe("ga");
  });

  it("isn't there without six alliances", () => {
    const shown = home({ exploration: null });
    expect(shown.find(IslandButton)).toBeNull();
    expect(shown.find(Destination)).toBeNull();
  });

  it("opens the map from your portrait before a region has been chosen", () => {
    const shown = home({ exploration: { region: null } });
    expect(shown.find(Company)!.children.type).toBe(Destination);
    const destination = shown.find(Destination)!;
    expect(destination.region).toBeNull();
    destination.onOpen(new Control("destination"));
    expect(shown.find(IslandMap)).not.toBeNull();
  });

  it("opens, and keeps scenes and the crab waiting until it closes", () => {
    const gift = { key: "level:7:5", kind: "pack" } as const;
    const shown = home({ gifts: { waiting: [gift], opened: 1 } });
    expect(shown.find(IslandMap)).toBeNull();
    expect(shown.find(CrabCard)!.hidden).toBe(false);
    shown.openMap();
    expect(shown.find(IslandMap)).not.toBeNull();
    expect(shown.find(CrabCard)!.hidden).toBe(true);
    shown.find(IslandMap)!.onClose();
    expect(shown.find(IslandMap)).toBeNull();
    expect(shown.find(CrabCard)!.hidden).toBe(false);

    const later = home({ scenes: [arrival] });
    later.openMap();
    expect(later.find(SceneQueue)!.scene).toBeNull();
    later.find(IslandMap)!.onClose();
    expect(later.find(SceneQueue)!.scene).toEqual(arrival);
  });

  it("tells your powers whether the region they explore lacks anything", () => {
    const lacking = (over?: Partial<MePayload>) => home(over).find(Company)!.view.lacking;
    expect(lacking()).toBe(true);
    expect(lacking({ exploration: { region: null } })).toBe(false);
    const colors = Object.values(REGIONS.find(({ key }) => key === "ga")!.colors);
    const collection = fresh.me.collection.map((mask) => ({ ...mask, unlocked_colors: colors }));
    expect(lacking({ collection })).toBe(false);
  });

  it("gives focus back to what opened it, or to the map's button if that's gone", () => {
    const shown = home();
    const line = new Control("line");
    shown.find(Destination)!.onOpen(line);
    shown.find(IslandMap)!.onClose();
    shown.find(IslandMap);
    expect(page.activeElement.name).toBe("line");

    page.activeElement = body;
    shown.find(Destination)!.onOpen(line);
    shown.find(IslandMap);
    line.isConnected = false;
    shown.find(IslandMap)!.onClose();
    shown.find(IslandMap);
    expect(page.activeElement.name).toBe("map button");
  });
});

describe("a choice on the map", () => {
  const PATCH = "PATCH /api/me/exploring";
  /** What Home says itself, in view wherever the page is scrolled to. */
  const notice = (shown: ReturnType<typeof home>) => {
    expect(shown.all(InlineNotice)).toEqual([]);
    const error = shown.find(NotSaved)?.exploring.error ?? null;
    if (error) {
      const floats = shown.all("div").filter(({ props }) => /\bfixed\b/.test(props.className ?? ""));
      expect(floats).toHaveLength(1);
      expect(floats[0].props.children.type).toBe(NotSaved);
    }
    return error;
  };

  it("shows at once, and goes back when it's refused, which the map says", async () => {
    answers[PATCH] = refuse(LOOK_WAITING, LOOK_WAITING_LINE);
    const shown = home();
    shown.openMap();
    const saved = shown.exploring().save("le");
    expect(shown.exploring()).toMatchObject({ shown: "le", saved: "ga", saving: true });
    await shown.wait();
    expect(await saved).toBe(false);
    expect(shown.exploring()).toMatchObject({ shown: "ga", saving: false, error: LOOK_WAITING_LINE });
    // Not twice.
    expect(shown.find(NotSaved)).toBeNull();
  });

  it("says on Home why it was refused if the map is closed by then, without moving the page", async () => {
    let answer = (_: Response) => {};
    answers[PATCH] = () => new Promise((resolve) => (answer = resolve));
    const shown = home();
    shown.openMap();
    void shown.exploring().save("le");
    shown.find(IslandMap)!.onClose();
    expect(shown.region()).toBe("le");
    expect(notice(shown)).toBeNull();
    await shown.wait();
    answer(refuse(LOOK_WAITING, LOOK_WAITING_LINE)());
    await shown.wait();
    expect(shown.region()).toBe("ga");
    expect(notice(shown)).toBe(LOOK_WAITING_LINE);
    shown.find(NotSaved)!.exploring.clearError();
    expect(notice(shown)).toBeNull();
  });

  it("closes the map if exploring isn't possible anymore, and covers nothing", async () => {
    answers[PATCH] = refuse(CANT_EXPLORE, CANT_EXPLORE_LINE);
    const shown = home();
    shown.openMap();
    answers["GET /api/me"] = () => json({ ...shown.me, exploration: null, scenes: [arrival] });
    void shown.exploring().save("le");
    await shown.wait();
    expect(shown.find(IslandMap)).toBeNull();
    expect(shown.find(IslandButton)).toBeNull();
    expect(shown.find(Destination)).toBeNull();
    expect(notice(shown)).toBe(CANT_EXPLORE_LINE);
    expect(page.activeElement.name).toBe("pack");
    // What waited behind the map plays.
    expect(shown.find(SceneQueue)!.scene).toEqual(arrival);

    // It doesn't open by itself when it's possible again.
    answers["GET /api/me"] = () => json(shown.me);
    shown.find(Company)!.onWear({ character: "you", maskId: null });
    await shown.wait();
    expect(shown.find(IslandButton)).not.toBeNull();
    expect(shown.find(IslandMap)).toBeNull();
  });
});

describe("the open map", () => {
  const exploring: ExploringState = {
    shown: null, saved: null, save: async () => true, saving: false, error: null, clearError: () => {},
  };
  const escape = () => page.dispatchEvent(Object.assign(new Event("keydown"), { key: "Escape" }));

  it("closes its card with Escape, and then itself", () => {
    const onClose = vi.fn();
    const view = { company: [], masks: [], unmet: [] };
    const shown = run(IslandMap, { view, exploring, onClose });
    stop = shown.stop;
    shown.find(IslandPlaces)!.onOpen("ga");
    expect(shown.find(IslandPlaces)!.open).toBe("ga");
    escape();
    expect(shown.find(IslandPlaces)!.open).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    escape();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("with reduced motion", () => {
  const read = (name: string) => readFileSync(new URL(`../app/components/${name}`, import.meta.url), "utf8");

  it("keeps the elemental signs still", () => {
    const css = read("RegionSign.module.css");
    const [moving, calm] = css.split("@media (prefers-reduced-motion: reduce)");
    const names = (moving.match(/^\.\w+(?= \{ animation)/gm) ?? []).sort();
    expect(names).toEqual(REGIONS.map(({ key }) => `.${key}`).sort());
    const still = calm.match(/([^{}]+)\{ animation: none; \}/)![1];
    expect(still.split(",").map((name) => name.trim()).sort()).toEqual(names);
  });

  it("doesn't slide the island under a card", () => {
    const slides = read("IslandMap.tsx").match(/className="[^"]*transition-transform[^"]*"/g) ?? [];
    expect(slides).toHaveLength(1);
    expect(slides[0]).toContain("motion-reduce:transition-none");
  });
});
