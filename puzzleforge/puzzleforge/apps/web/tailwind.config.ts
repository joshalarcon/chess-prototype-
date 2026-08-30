import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        walnut: { dark: "#241a13", DEFAULT: "#3a2a1c", light: "#5c422b" },
        parchment: { DEFAULT: "#f2e8d5", dim: "#d8c9a8" },
        brass: { DEFAULT: "#c8973e", bright: "#e0b563" },
        square: { light: "#ecdfc0", dark: "#8a6540" },
        success: "#6f9450",
        danger: "#a9503f",
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
