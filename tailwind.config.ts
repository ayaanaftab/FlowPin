import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // FlowPin brand tokens. "flow" (primary actions, movement) and
        // "pin" (accent, marks what matters) are the two-tone identity;
        // everything else is supporting neutrals. Keep using these tokens
        // rather than raw Tailwind colors (teal-*, gray-*) in new code so
        // the palette stays centralized here.
        flow: {
          50: "#EEF1FE",
          100: "#DCE3FD",
          400: "#7B93EE",
          500: "#5578E8",
          600: "#3E63DD",
          700: "#3151C4",
          800: "#2740A0",
        },
        pin: {
          50: "#FFF7E8",
          100: "#FFEBC2",
          500: "#F7B94A",
          600: "#F5A623",
          700: "#D8900F",
          800: "#B3760A",
        },
        leaf: {
          50: "#EAFBF4",
          100: "#D2F5E6",
          500: "#3FB88B",
          600: "#2F9E75",
          700: "#24805F",
        },
        ink: "#1C2333",
        slate: {
          DEFAULT: "#626B85",
          400: "#9AA3B8",
        },
        mist: "#F4F6FB",
        cloud: "#E4E8F1",
        // Dark theme surfaces -- "night" family. Kept alongside the light
        // tokens above (not replacing them) so a light/dark toggle stays
        // possible later without redoing the palette.
        night: {
          bg: "#12141C",
          surface: "#1B1E29",
          border: "#2A2E3D",
          text: "#E7E9F0",
          muted: "#8A93AC",
        },
      },
      fontFamily: {
        display: ["Sora", "sans-serif"],
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
