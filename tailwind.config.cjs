module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: {
          bg: "#020617",
          surface: "#020617",
          surfaceAlt: "#0B1220",
          accent: "#38BDF8",
        },
        frost: {
          bg: "#E5F1FF",
          surface: "#FFFFFF",
          surfaceAlt: "#F1F5F9",
          accent: "#2563EB",
        },
      },
      borderRadius: {
        xl: "16px",
        "2xl": "24px",
      },
      boxShadow: {
        "window-dark": "0 24px 80px rgba(0,0,0,0.45)",
      },
    },
  },
  plugins: [],
};
