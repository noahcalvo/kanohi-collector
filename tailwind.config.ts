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
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        "reveal-in": "reveal-in 700ms ease-out both",
        "reveal-fade": "reveal-fade 700ms ease-out both",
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
