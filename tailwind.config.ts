import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#172027",
        paper: "#f8faf7",
        line: "#d8ded8",
        forest: "#164b35",
        mint: "#dcefe4",
        coral: "#e76f51",
        amber: "#f4a261",
        sky: "#3a86ff"
      },
      boxShadow: {
        panel: "0 18px 60px rgba(23, 32, 39, 0.10)"
      }
    }
  },
  plugins: []
};

export default config;
