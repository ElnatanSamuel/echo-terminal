import React, { useState } from "react";
import TerminalLayout from "./components/TerminalLayout.jsx";

const THEMES = {
  carbon: "carbon",
  monoslate: "monoslate",
  obsidian: "obsidian",
  deepindigo: "deepindigo",
  amber: "amber",
};

export default function App() {
  const [theme, setTheme] = useState(THEMES.carbon);

  return (
    <div className="w-screen h-screen">
      <TerminalLayout theme={theme} onThemeChange={setTheme} />
    </div>
  );
}
