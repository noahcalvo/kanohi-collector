import type { Config } from "tailwindcss";

/** Under mask and pack art. */
const ART_SHADOWS = ["0 10px 18px rgba(15, 23, 42, 0.16)", "0 4px 6px rgba(15, 23, 42, 0.1)"];

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  // A tap leaves a phone hovering over what it touched, so only a mouse gets those looks.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      keyframes: {
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        "reveal-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "reveal-fade": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "pack-rock": {
          "0%, 50%, 100%": { transform: "rotate(0deg)" },
          "25%": { transform: "translateX(-2px) rotate(-1.5deg)" },
          "75%": { transform: "translateX(2px) rotate(1.5deg)" },
        },
        // A pack that's swapped away, and the one that comes for it.
        "pack-leave": {
          to: { opacity: "0", transform: "translateX(-137%) rotate(-8deg)" },
        },
        "pack-arrive": {
          from: { opacity: "0", transform: "translateX(137%) rotate(8deg)" },
        },
        "pack-fade": {
          to: { opacity: "0" },
        },
        // Someone arrives: the mist parts, they step out of it, and their eyes come on.
        "mist-left": {
          to: { opacity: "0", transform: "translateX(-50%)" },
        },
        "mist-right": {
          to: { opacity: "0", transform: "translateX(50%)" },
        },
        "step-out": {
          from: { opacity: "0.15", filter: "brightness(1.6)" },
          to: { opacity: "1", filter: "brightness(1)" },
        },
        "eyes-on": {
          "0%": { opacity: "0" },
          "30%": { opacity: "1" },
          "45%": { opacity: "0.35" },
          "60%, 100%": { opacity: "1" },
        },
        // Makuta's, in the legend. No lids: the light goes out and comes back. First a glimpse,
        // dark again, then all of it.
        "blink-open": {
          "0%, 42%, 56%": { opacity: "0" },
          "24%": { opacity: "0.75" },
          "100%": { opacity: "1" },
        },
        // And from then on: lit for a good while, then slowly out and back.
        blink: {
          "0%, 72%, 92%, 100%": { opacity: "1" },
          "79%, 83%": { opacity: "0" },
        },
        // The crab comes with a pack: quick little steps on the spot, then it stands still.
        scurry: {
          "0%, 100%": { transform: "none" },
          "10%, 34%, 58%": { transform: "translateX(-3px) rotate(-8deg)" },
          "22%, 46%, 70%": { transform: "translateX(3px) rotate(8deg)" },
          "82%": { transform: "translateX(-1px) rotate(-4deg)" },
          "92%": { transform: "translateX(1px) rotate(2deg)" },
        },
        // And the marks over its head.
        exclaim: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "12%, 55%": { opacity: "1", transform: "none" },
          "100%": { opacity: "0", transform: "translateY(-4px)" },
        },
        "exclaim-calm": {
          "0%, 100%": { opacity: "0" },
          "20%, 55%": { opacity: "1" },
        },
        // The arrow beside a row with someone further along.
        "soft-blink": {
          "50%": { opacity: "0.15" },
        },
        // These two end at the element's own opacity and size.
        bloom: {
          "0%": { opacity: "0", transform: "scale(0.4)" },
          "45%": { opacity: "var(--bloom-peak)" },
        },
        "bloom-fade": {
          from: { opacity: "0" },
        },
        burst: {
          "0%": { opacity: "0", transform: "translate(-50%, -50%)" },
          "8%": { opacity: "1" },
          "55%": { opacity: "1", transform: "translate(var(--x), var(--y))" },
          "100%": {
            opacity: "0",
            transform: "translate(calc(var(--x) * 1.15), calc(var(--y) + 90px))",
          },
        },
        rays: {
          "0%": { opacity: "0", transform: "rotate(0deg)" },
          "10%": { opacity: "0.6" },
          "100%": { transform: "rotate(90deg)" },
        },
        "bar-grow": {
          from: { width: "var(--from, 0%)" },
        },
        "fade-out": {
          to: { opacity: "0" },
        },
        // The rule over your new title catches the light.
        "first-light": {
          from: { transform: "translateX(-100%)" },
          to: { transform: "translateX(100%)" },
        },
        // A line through the name you gave the crab, from its start to its end.
        "cross-out": {
          from: { backgroundSize: "0% 2px" },
          to: { backgroundSize: "100% 2px" },
        },
        // The little shop: a mask is set down on the shelf, and once it's full, a wave runs along
        // it and light crosses the wood. Shelf.tsx says when.
        "set-down": {
          from: { opacity: "0", transform: "translateY(90px) scale(2.6)" },
          "35%": { opacity: "1" },
          to: { opacity: "1", transform: "none" },
        },
        "shelf-hop": {
          "0%, 100%": { transform: "none" },
          "45%": { transform: "translateY(-14px)" },
        },
        "shelf-light": {
          from: { transform: "translateX(-100%)" },
          to: { transform: "translateX(100%)" },
        },
        // The small pictures in the Chronicle.
        "roll-in": {
          from: { opacity: "0", transform: "translateX(-60px) rotate(-360deg)" },
        },
        "rise-in": {
          "0%": { opacity: "0", transform: "translateY(22%)" },
          "60%": { opacity: "1", transform: "translateY(-4%)" },
        },
        "slide-up-in": {
          from: { opacity: "0", transform: "translateY(100%)" },
        },
        "slide-up-out": {
          to: { opacity: "0", transform: "translateY(-100%)" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "reveal-in": "reveal-in 700ms ease-out both",
        "reveal-fade": "reveal-fade 700ms ease-out both",
        "fade-out": "fade-out 700ms ease-out both",
        "pack-rock": "pack-rock 3600ms ease-in-out infinite",
        // As long as SWAP_LEAVE_MS in usePackOpening.ts.
        "pack-leave": "pack-leave 450ms ease-in both",
        "pack-arrive": "pack-arrive 700ms cubic-bezier(0.3, 0.8, 0.3, 1) both",
        "pack-fade": "pack-fade 450ms ease-out both",
        "mist-left": "mist-left 3400ms ease-out both",
        "mist-right": "mist-right 3400ms ease-out both",
        "step-out": "step-out 2400ms ease-out 1000ms both",
        "eyes-on": "eyes-on 900ms ease-out 2700ms both",
        blink: "blink 5s ease-in-out infinite",
        "blink-open": "blink-open 1700ms ease-in-out both, blink 5s ease-in-out 1700ms infinite",
        // Three times, then it holds still.
        "soft-blink": "soft-blink 2800ms ease-in-out 3",
        scurry: "scurry 1300ms ease-in-out 300ms both",
        exclaim: "exclaim 2000ms ease-out both",
        "exclaim-calm": "exclaim-calm 2400ms ease-in-out both",
        "first-light": "first-light 1800ms ease-in-out 300ms both",
        "cross-out": "cross-out 500ms ease-out both",
        "roll-in": "roll-in 1600ms ease-out both",
        "rise-in": "rise-in 1400ms ease-out both",
        // Behind a mask, once its color is nearly in. RevealEffects sets --reveal-delay.
        bloom: "bloom 1600ms ease-out var(--reveal-delay) both",
        "bloom-fade": "bloom-fade 700ms ease-out both",
        burst: "burst 1500ms cubic-bezier(0.15, 0.7, 0.4, 1) var(--reveal-delay) both",
        rays: "rays 16s ease-out var(--reveal-delay) both",
        // Protodermis: the bar fills once the mask is in. On a level up it reaches the end
        // at 1500ms, then the level changes and the bar starts over.
        "bar-fill": "bar-grow 900ms ease-out 600ms both",
        "bar-fill-over":
          "bar-grow 900ms ease-out 600ms both, fade-out 200ms ease-out 1500ms forwards",
        "bar-refill": "bar-grow 700ms ease-out 1500ms both",
        "level-in": "slide-up-in 500ms ease-out 1500ms both",
        "level-out": "slide-up-out 500ms ease-out 1500ms both",
      },
      // Page content, then popovers, the bottom nav, full screens, dialogs, veils.
      zIndex: {
        raised: "10",
        popover: "50",
        nav: "100",
        screen: "200",
        dialog: "300",
        veil: "400",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 14px rgba(15, 23, 42, 0.06)",
        float: "0 4px 12px rgba(15, 23, 42, 0.06), 0 16px 40px rgba(15, 23, 42, 0.1)",
      },
      dropShadow: {
        art: ART_SHADOWS,
        // The same two, one to an element, for art with something animated inside it. See docs/UI.md.
        "art-far": ART_SHADOWS[0],
        "art-near": ART_SHADOWS[1],
        // Head sets --eye-glow to the color of the wearer's eyes.
        eyes: ["0 0 1.5px rgb(var(--eye-glow))", "0 0 3px rgb(var(--eye-glow) / 0.7)"],
        // At their brightest, when a tap on the face is answered.
        "eyes-flash": [
          "0 0 2px rgb(var(--eye-glow))",
          "0 0 3px rgb(var(--eye-glow))",
          "0 0 6px rgb(var(--eye-glow))",
          "0 0 14px rgb(var(--eye-glow))",
        ],
      },
      fontFamily: {
        "voya-nui": ["var(--font-voya-nui)"],
      },
    },
  },
  plugins: [],
};

export default config;
