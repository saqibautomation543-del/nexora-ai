import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/sections/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/studios/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        nexora: {
          white: "#FFFFFF",
          lavender: "#F5F3FF",
          purple: "#7C3AED",
          "purple-dark": "#6D28D9",
          cyan: "#06B6D4",
          blue: "#2563EB",
          navy: "#0F172A",
          slate: "#475569",
        },
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-space-grotesk)", "var(--font-plus-jakarta)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glass: "0 8px 32px rgba(15, 23, 42, 0.07), inset 0 1px 0 rgba(255, 255, 255, 0.85)",
        "glass-hover": "0 16px 40px rgba(124, 58, 237, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.95)",
        "glow-purple": "0 0 32px rgba(124, 58, 237, 0.25)",
        "glow-cyan": "0 0 32px rgba(6, 182, 212, 0.25)",
      },
      backgroundImage: {
        "nexora-gradient": "linear-gradient(135deg, #2563EB 0%, #7C3AED 55%, #06B6D4 100%)",
        "nexora-soft": "radial-gradient(circle at 20% 20%, rgba(124,58,237,0.10), transparent 45%), radial-gradient(circle at 80% 10%, rgba(6,182,212,0.12), transparent 42%), radial-gradient(circle at 50% 90%, rgba(37,99,235,0.08), transparent 50%)",
      },
      animation: {
        "float-slow": "float 7s ease-in-out infinite",
        "float-delayed": "float 9s ease-in-out 2s infinite",
        "pulse-soft": "pulseSoft 4s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-12px) rotate(1.5deg)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.65" },
          "50%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
