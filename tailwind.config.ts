import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        // Calm Executive Design System (Unified Light Mode)
        brand: {
          bg: "#F8FAFC",
          surface: "#FFFFFF",
          navy: "#0F172A",
          "navy-light": "#1E293B",
          "navy-dark": "#0F172A",
          card: "#FFFFFF",
          border: "#E2E8F0",
          "border-strong": "#CBD5E1",
          teal: "#0D9488",
          "teal-hover": "#0F766E",
          orange: "#0D9488",
          "orange-hover": "#0F766E",
          amber: "#D97706",
          "amber-light": "#FEF3C7",
          dark: "#0F172A",
          muted: "#475569",
        },
        border: "var(--border)",
        input: "var(--border)",
        ring: "var(--primary)",
        background: "var(--bg)",
        foreground: "var(--text)",
        primary: {
          DEFAULT: "#0D9488",
          foreground: "#FFFFFF",
        },
        secondary: {
          DEFAULT: "#0F172A",
          foreground: "#FFFFFF",
        },
        destructive: {
          DEFAULT: "#DC2626",
          foreground: "#FFFFFF",
        },
        muted: {
          DEFAULT: "#F1F5F9",
          foreground: "#475569",
        },
        accent: {
          DEFAULT: "#F0FDFA",
          foreground: "#0F766E",
        },
        popover: {
          DEFAULT: "#FFFFFF",
          foreground: "#0F172A",
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#0F172A",
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', ...defaultTheme.fontFamily.sans],
        arabic: ['"IBM Plex Sans Arabic"', ...defaultTheme.fontFamily.sans],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};

export default config;
