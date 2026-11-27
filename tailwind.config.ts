import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./context/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#2F6BFF",
          dark: "#1E5AE8",
          soft: "#EAF1FF",
        },
        ink: "#122033",
        sidebar: "#0B1730",
      },
      boxShadow: {
        card: "0 10px 30px rgba(18, 32, 51, 0.06)",
        frame: "0 20px 60px rgba(27, 68, 166, 0.18)",
      },
    },
  },
  plugins: [],
};

export default config;
