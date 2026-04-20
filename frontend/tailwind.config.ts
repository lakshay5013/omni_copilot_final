import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "#334155",
        input: "#475569",
        ring: "#22d3ee",
        background: "#020617",
        foreground: "#e2e8f0",
        primary: {
          DEFAULT: "#0f172a",
          foreground: "#f8fafc"
        },
        secondary: {
          DEFAULT: "#1e293b",
          foreground: "#f8fafc"
        },
        destructive: {
          DEFAULT: "#ef4444",
          foreground: "#fef2f2"
        },
        accent: {
          DEFAULT: "#0f172a",
          foreground: "#f8fafc"
        }
      },
      container: {
        center: true,
        padding: "1rem"
      }
    }
  },
  plugins: []
};

export default config;
