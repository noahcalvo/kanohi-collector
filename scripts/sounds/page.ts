import { createIsland } from "../../app/lib/ambient/island";
import { WORN, equipFrame, snapAt, type EquipRun } from "../../app/lib/equipMotion";
import { stageMs, type PackReveal } from "../../app/lib/packReveal";
import { finishesTear, tearAt } from "../../app/lib/packTear";
import { FLASH_FROM, clamp, maskPose, risePose } from "../../app/lib/revealMotion";
import { createEffects, type SoundName, type SoundOptions } from "../../app/lib/sound/effects";
import { createTypingVoice, type TypingVoice } from "../../app/lib/sound/typingSounds";
import { typingTimes } from "../../app/lib/typing";
import type { Rarity } from "../../lib/types";

// A page to hear every sound effect on, next to the movement it goes with. The build puts
// the pictures in ART. Not part of the app.

declare const ART: Record<string, string>;

const find = <T extends HTMLElement>(selector: string, root: ParentNode = document) =>
  root.querySelector<T>(selector)!;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

document.querySelectorAll<HTMLImageElement>("[data-art]").forEach((image) => {
  image.src = ART[image.dataset.art!];
});

// --- Sound ---

let context: AudioContext | null = null;
let effects: ReturnType<typeof createEffects> | null = null;
let island: ReturnType<typeof createIsland> | null = null;

function wake() {
  context ??= new AudioContext();
  effects ??= createEffects(context);
  void context.resume();
  return context;
}
["pointerdown", "pointerup", "keydown"].forEach((type) => window.addEventListener(type, wake, true));

const play = (name: SoundName, options?: SoundOptions) => {
  wake();
  return effects!.play(name, options);
};

const music = find("#music");
music.addEventListener("click", () => {
  const on = music.getAttribute("aria-pressed") !== "true";
  music.setAttribute("aria-pressed", String(on));
  island ??= createIsland(wake());
  if (on) island.play();
  else island.pause();
});

// --- Opening a pack ---

interface Pull {
  label: string;
  art: string;
  rarity: Rarity;
  landing: SoundName;
  newColor?: boolean;
  /** Protodermis for a mask the player had, and whether it fills the bar. */
  gain?: "some" | "level";
}

const PULLS: Pull[] = [
  { label: "New Common", art: "hunaGray", rarity: "COMMON", landing: "newCommon" },
  { label: "New Common, new color", art: "hunaOrange", rarity: "COMMON", landing: "newCommon", newColor: true },
  { label: "Duplicate", art: "hunaGray", rarity: "COMMON", landing: "duplicate", gain: "some" },
  { label: "Duplicate, new color", art: "hunaOrange", rarity: "COMMON", landing: "duplicate", newColor: true, gain: "some" },
  { label: "Duplicate, level up", art: "hunaGray", rarity: "COMMON", landing: "duplicate", gain: "level" },
  { label: "New Rare, new color", art: "miru", rarity: "RARE", landing: "newRare", newColor: true },
  { label: "Mythic", art: "vahi", rarity: "MYTHIC", landing: "mythic", newColor: true },
];

const reveal = find("#reveal");
const pack = find(".pack", reveal);
const top = find("[data-top]", reveal);
const dark = find(".dark", reveal);
const mask = find(".mask", reveal);
const say = find("#revealSay");
let run = 0;
let pull = PULLS[0];

function drawTop(progress: number, lift = 0) {
  top.style.transform = `translate(${lift * 26}px, ${-lift * 90}px) rotate(${progress * 6 + lift * 16}deg)`;
  top.style.opacity = String(1 - lift);
}

function tearTo(progress: number) {
  wake();
  effects!.tearTo(progress);
}

function closePack() {
  run += 1;
  pack.style.opacity = "1";
  pack.style.transform = "translate(-50%, -50%)";
  drawTop(0);
  [dark, mask].forEach((el) => (el.style.opacity = "0"));
  [dark, mask].forEach((el) => (find<HTMLImageElement>("img", el).src = ART[pull.art]));
  say.textContent = "";
}

/** Calls `draw` with 0 to 1 over `ms`. False if another run has begun. */
function animate(ms: number, draw: (k: number) => void): Promise<boolean> {
  const mine = run;
  const startedAt = performance.now();
  return new Promise((resolve) => {
    const frame = (now: number) => {
      if (mine !== run) return resolve(false);
      const k = clamp((now - startedAt) / ms);
      draw(k);
      if (k < 1) requestAnimationFrame(frame);
      else resolve(true);
    };
    requestAnimationFrame(frame);
  });
}

async function openFrom(progress: number) {
  const state: PackReveal = { stage: "rise", index: 0, rarities: [pull.rarity], choice: null };
  const { landing, newColor, gain, label } = pull;

  if (progress < 1) {
    const going = await animate(700 * (1 - progress) + 80, (k) => {
      const next = progress + (1 - progress) * k * k * (3 - 2 * k);
      tearTo(next);
      drawTop(next);
    });
    if (!going) return;
  }

  play("tearOff");
  const riseMs = stageMs(state)!;
  play("rise", { seconds: riseMs / 1000, delay: 0.12 });
  say.textContent = "Which mask is it?";
  const rose = await animate(riseMs, (k) => {
    const pose = risePose(k, false);
    drawTop(1, pose.pack.top);
    pack.style.opacity = String(pose.pack.opacity);
    pack.style.transform = `translate(-50%, ${-50 + pose.pack.y * 100}%) rotate(${pose.pack.roll}deg)`;
    dark.style.opacity = String(clamp(k * 5));
    dark.style.transform = `translateY(${pose.mask.y * 100}%) scale(${pose.mask.scale}) rotate(${pose.mask.roll}deg)`;
  });
  if (!rose || !(await animate(stageMs({ ...state, stage: "guess" })!, () => {}))) return;

  const turnMs = stageMs({ ...state, stage: "turn" })!;
  const lands = (FLASH_FROM * turnMs) / 1000;
  const floods = 0.12 * (turnMs / 1000);
  play("flood", { delay: floods, seconds: lands - floods });
  play(landing, { delay: lands });
  if (newColor) play("newColor", { delay: lands + (pull.rarity === "MYTHIC" ? 1.1 : 0.55) });
  mask.style.opacity = "1";
  const turned = await animate(turnMs, (k) => {
    const { flood } = maskPose("turn", k * turnMs, turnMs, false);
    mask.style.clipPath = `inset(${(1 - flood) * 100}% 0 0 0)`;
  });
  if (!turned) return;
  dark.style.opacity = "0";
  say.textContent = label;
  if (!gain) return;
  play("protodermis", { delay: 0.6, seconds: 0.9 });
  if (gain === "level") play("levelUp", { delay: 1.5 });
}

const drag = { x: 0, progress: 0, held: false };
pack.addEventListener("pointerdown", (e) => {
  if (say.textContent) closePack();
  Object.assign(drag, { x: e.clientX, progress: 0, held: true });
  pack.setPointerCapture(e.pointerId);
  tearTo(0);
});
pack.addEventListener("pointermove", (e) => {
  if (!drag.held) return;
  const { progress } = tearAt(Math.abs(e.clientX - drag.x), pack.clientWidth, 1);
  tearTo(progress);
  drag.progress = progress;
  drawTop(progress);
  if (progress >= 1) letGo();
});
const letGo = () => {
  if (!drag.held) return;
  drag.held = false;
  if (finishesTear(drag.progress)) void openFrom(drag.progress);
  else drawTop(0);
};
pack.addEventListener("pointerup", letGo);
pack.addEventListener("pointercancel", letGo);

PULLS.forEach((option) => {
  const button = document.createElement("button");
  button.textContent = option.label;
  button.addEventListener("click", async () => {
    pull = option;
    closePack();
    const mine = run;
    await wait(250);
    if (mine === run) void openFrom(0);
  });
  find("#pulls").append(button);
});
closePack();

// --- Equipping ---

const equip = find("#equip");
const equipHead = find(".head", equip);
const equipMask = find(".mask", equip);
equipMask.style.opacity = "1";

function drawEquip(pose: typeof WORN) {
  equipHead.style.opacity = String(pose.head);
  equipHead.style.transform = `translateY(${pose.headY * 100}%)`;
  equipMask.style.transform = `translateY(${pose.maskY * 100}%) scale(${pose.scale})`;
}

let equipRun = 0;
find("#equipButton").addEventListener("click", () => {
  const mine = (equipRun += 1);
  const startedAt = performance.now();
  const putOn: EquipRun = {
    startedAt,
    // As quick as a good connection.
    answer: { at: startedAt + 200, saved: true },
    leaveAt: startedAt + 2600,
    wasOn: false,
    calm: false,
  };
  play("snap", { delay: (snapAt(putOn)! - startedAt) / 1000 });
  const frame = (now: number) => {
    if (mine !== equipRun) return;
    const { pose, over } = equipFrame(putOn, now);
    drawEquip(pose);
    if (!over) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
});

// --- One at a time ---

/** A text as the tutorial types it, without the letters. */
function type(voice: TypingVoice, text: string) {
  const say = createTypingVoice(voice);
  typingTimes(text).forEach((ms, i) => {
    const name = say(text[i], ms);
    if (name) play(name, { delay: ms / 1000 });
  });
}

const LIST: [string, string, () => void][] = [
  ["Equip click", "A mask snaps onto a head.", () => play("snap")],
  ["Pack tears", "Bites like paper, then runs off smooth. Swipe the pack above to control it.", () => {
    void animate(780, (k) => tearTo(k * k * (3 - 2 * k)));
  }],
  ["Pack comes apart", "The last fibers give at once, and the top is off.", () => play("tearOff")],
  ["Mask rises", "The dark shape comes up. The same for every mask.", () => play("rise", { seconds: 2.3 })],
  ["Color floods in", "Builds until the color reaches the top.", () => play("flood", { seconds: 0.85 })],
  ["New Common", "Lands as the light comes on.", () => play("newCommon")],
  ["New Rare", "Also when a starter mask is claimed, and as the name of someone who joined shows.", () => play("newRare")],
  ["Mythic", "The biggest moment in the game.", () => play("mythic")],
  ["Duplicate", "Quiet on purpose.", () => play("duplicate")],
  ["New color", "On top of any of the four above.", () => play("newColor")],
  ["Protodermis", "The bar fills.", () => play("protodermis")],
  ["Level up", "The bar reaches the end.", () => play("levelUp")],
  ["Pack ready", "The countdown ends while Home is open.", () => play("packReady")],
  ["Scope finds masks", "The first, then the second.", () => {
    play("found", { progress: 0 });
    play("found", { progress: 1, delay: 0.7 });
  }],
  ["Swap the pack", "The old one leaves, the new one comes.", () => {
    play("packLeaves");
    play("packArrives", { delay: 0.6 });
  }],
  ["A wave", "You wake up on the beach, with music off.", () => play("wave")],
  ["Typing the legend", "White on black, before there's a you.", () =>
    type("legend", "In the time before time...\nThe Great Spirit Mata Nui watched over a people known as the Matoran.")],
  ["Typing on the island", "Everything typed from the beach on.", () =>
    type("island", "The first stone sinks. The second skips twice.\nThe third skips eleven times, all the way out to the reef.")],
  ["Ally of a region", "As the title shows, once you know its Toa and its Turaga.", () => play("ally")],
  ["A name", "You write down the crab's name.", () => play("named")],
  ["A mask on the shelf", "All twelve, one after another, as they're set down in The little shop.", () => {
    for (let i = 0; i < 12; i++) play("shelved", { progress: i / 11, delay: i * 0.19 });
  }],
  ["A full shelf", "The twelfth stands there. Bigger than a new Rare, smaller than a Mythic.", () => play("fullShelf")],
  ["Someone joins", "Mist parts, their eyes come on, then their name shows.", () => {
    play("mist");
    play("eyes", { delay: 2.97 });
    play("newRare", { delay: 4.4 });
  }],
];
LIST.forEach(([name, about, onClick]) => {
  const row = document.createElement("li");
  const button = document.createElement("button");
  button.textContent = name;
  button.addEventListener("click", onClick);
  const text = document.createElement("span");
  text.textContent = about;
  row.append(button, text);
  find("#sounds").append(row);
});

// For measuring.
Object.assign(window, { createEffects, createIsland });
