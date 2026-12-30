import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CharacterHead } from "../app/components/CharacterHead";
import { FriendHead } from "../app/components/FriendHead";
import { PlayerEyes } from "../app/components/PlayerEyes";
import { EyeColorPicker } from "../app/settings/EyeColorPicker";
import { character } from "../lib/company/cast";
import { EYE_COLORS, eyeColorOf, type EyeColor } from "../lib/company/eyeColors";
import { mePayload } from "../lib/engine";
import { PLAYER, playerWith } from "./fakePlayer";

function wearing(color: EyeColor, child: ReactElement) {
  return renderToStaticMarkup(
    createElement(PlayerEyes.Provider, { value: color }, child),
  );
}

describe("your eye color", () => {
  it("keeps the original and all nine classic eye piece colors distinct", () => {
    expect(Object.keys(EYE_COLORS).sort()).toEqual([
      "dark blue", "dark pink", "default", "green", "light blue", "medium blue",
      "neon green", "neon orange", "neon yellow", "red",
    ]);
    expect(new Set(Object.values(EYE_COLORS).map((eyes) => eyes.glow)).size).toBe(10);
    expect(EYE_COLORS.default).toEqual(character("you").eyes);
  });

  it("accepts only known choices from storage", () => {
    expect(eyeColorOf("dark pink")).toBe("dark pink");
    for (const stored of [null, "unknown", "constructor", "__proto__"]) {
      expect(eyeColorOf(stored)).toBe("default");
    }
  });

  it("changes the eyes and both layers of light, only on your face", () => {
    const { glow, center } = EYE_COLORS["dark pink"];
    const yours = wearing("dark pink", createElement(CharacterHead, { character: "you", worn: null }));
    expect(yours.split(`--eye-glow:${glow}`)).toHaveLength(4);
    for (const shade of center) expect(yours).toContain(shade);

    const gali = wearing("dark pink", createElement(CharacterHead, { character: "gali", worn: null }));
    expect(gali).toContain(`--eye-glow:${character("gali").eyes.glow}`);
    const friend = wearing("dark pink", createElement(FriendHead, { eyeColor: "default", worn: { kind: "old" }, size: "xl" }));
    expect(friend).toContain(`--eye-glow:${character("you").eyes.glow}`);
    expect(gali + friend).not.toContain(`--eye-glow:${glow}`);
  });

  it("shows your worn mask and a single named selection in Settings", async () => {
    const initialMe = await mePayload(true, PLAYER, await playerWith([]));
    initialMe.company = [{ character: "you", worn: { mask_id: "5", color: "white" } }];
    initialMe.eye_color = "light blue";
    const html = renderToStaticMarkup(createElement(EyeColorPicker, { initialMe, requestedAfter: undefined }));
    expect(html).toContain("/masks/5/");
    expect(html).toContain("Light blue");
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(9);
  });
});
