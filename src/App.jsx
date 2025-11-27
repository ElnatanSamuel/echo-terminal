import React, { useState } from "react";
import TerminalLayout from "./components/TerminalLayout.jsx";

const THEMES = {
  midnight: "midnight",
  frost: "frost", // Nova
  ocean: "ocean",
  green: "green",
};

export default function App() {
  const [theme, setTheme] = useState(THEMES.midnight);

  return (
    <div className="w-screen h-screen">
      <TerminalLayout theme={theme} onThemeChange={setTheme} />
    </div>
  );
}
