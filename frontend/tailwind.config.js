/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#0f0f1a",
        secondary: "#1a1a2e",
        tertiary: "#16213e",
        accent: "#7c3aed",
        "accent-hover": "#6d28d9",
        surface: "#2d2d44",
      },
      fontFamily: {
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
