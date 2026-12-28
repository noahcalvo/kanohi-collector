import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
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
          "25%": { transform: "translateX(-3px) rotate(-2.5deg)" },
          "75%": { transform: "translateX(3px) rotate(2.5deg)" },
        },
        // Moves nothing, but still marks time.
        "pack-still": {
          to: { transform: "none" },
        },
        "pack-lift": {
          to: { opacity: "0", transform: "translateY(-64px) rotate(-6deg)" },
        },
        "pack-fade": {
          "0%, 55%": { opacity: "1" },
          "100%": { opacity: "0" },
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
        silhouette: {
          "0%": { opacity: "0", filter: "brightness(0) opacity(0.75)", transform: "scale(0.9)" },
          "25%, 55%": {
            opacity: "1",
            filter: "brightness(0) opacity(0.75)",
            transform: "scale(0.95)",
          },
          "68%": { filter: "brightness(2.4) opacity(1)", transform: "scale(1.06)" },
          "100%": { filter: "brightness(1) opacity(1)", transform: "scale(1)" },
        },
        "bar-grow": {
          from: { width: "var(--from, 0%)" },
        },
        "fade-out": {
          to: { opacity: "0" },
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
        // OpeningPack sets how long the lift and its fade take.
        // Two shakes. The pack opens at the end of a round, never during one.
        "pack-rock": "pack-rock 1800ms ease-in-out infinite",
        "pack-still": "pack-still 900ms linear infinite",
        "pack-lift": "pack-lift 900ms ease-in-out both",
        "pack-fade": "pack-fade 900ms ease-in-out both",
        // A mask's reveal. With a silhouette, the rest waits --reveal-delay for its color.
        silhouette: "silhouette 1500ms ease-in-out both",
        "reveal-in-late": "reveal-in 700ms ease-out var(--reveal-delay, 0ms) both",
        bloom: "bloom 1600ms ease-out var(--reveal-delay, 0ms) both",
        "bloom-fade": "bloom-fade 700ms ease-out both",
        burst: "burst 1500ms cubic-bezier(0.15, 0.7, 0.4, 1) var(--reveal-delay, 0ms) both",
        rays: "rays 16s ease-out var(--reveal-delay, 0ms) both",
        // Protodermis: the bar fills once the mask is in. On a level up it reaches the end
        // at 1500ms, then the level changes and the bar starts over. All after --reveal-delay.
        "bar-fill": "bar-grow 900ms ease-out calc(600ms + var(--reveal-delay, 0ms)) both",
        "bar-fill-over":
          "bar-grow 900ms ease-out calc(600ms + var(--reveal-delay, 0ms)) both, fade-out 200ms ease-out calc(1500ms + var(--reveal-delay, 0ms)) forwards",
        "bar-refill": "bar-grow 700ms ease-out calc(1500ms + var(--reveal-delay, 0ms)) both",
        "level-in": "slide-up-in 500ms ease-out calc(1500ms + var(--reveal-delay, 0ms)) both",
        "level-out": "slide-up-out 500ms ease-out calc(1500ms + var(--reveal-delay, 0ms)) both",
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
        art: ["0 10px 18px rgba(15, 23, 42, 0.16)", "0 4px 6px rgba(15, 23, 42, 0.1)"],
      },
      fontFamily: {
        "voya-nui": ["var(--font-voya-nui)"],
      },
    },
  },
  plugins: [],
};

export default config;
