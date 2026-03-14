/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: "#0A0A0F",
          secondary: "#111118",
          tertiary: "#15151D",
          surface: "#1B1B24",
        },
        neon: {
          red: "#FF003C",
          redLight: "#FF3361",
          redDark: "#AA0028",
          orange: "#FF6B35",
          white: "#FFFFFF",
        },
        glass: {
          surface: "rgba(17, 17, 24, 0.55)",
          surfaceHover: "rgba(17, 17, 24, 0.68)",
          border: "rgba(255, 0, 60, 0.2)",
          hairline: "rgba(255, 255, 255, 0.06)",
          glow: "rgba(255, 0, 60, 0.12)",
        },
        text: {
          primary: "#E6E6E6",
          secondary: "#888888",
          tertiary: "#666666",
          disabled: "#404040",
        },
        success: "#00E676",
        warning: "#FFD600",
        error: "#FF1744",
        info: "#FFFFFF",
      },
      spacing: {
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        xxl: '48px',
        xxxl: '64px',
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        full: '9999px',
      },
      fontSize: {
        xs: '11px',
        sm: '13px',
        md: '15px',
        lg: '17px',
        xl: '20px',
        xxl: '24px',
        xxxl: '32px',
        huge: '48px',
      },
    },
  },
  plugins: [],
}
