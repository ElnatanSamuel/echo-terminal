import React, { useState } from "react";

export default function InputBar({ onRun }) {
  const [value, setValue] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onRun(value);
    setValue("");
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="w-full rounded-full border border-white/15 bg-white/5 backdrop-blur-xl px-5 py-2.5 flex items-center gap-3 shadow-lg">
        <span className="text-xs font-mono text-sky-300/80">❯</span>
        <input
          className="flex-1 bg-transparent outline-none text-sm font-mono placeholder:text-slate-400"
          placeholder="Type a command or ask Echo…"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button
          type="submit"
          className="text-xs px-3 py-1.5 rounded-full bg-sky-500 text-white hover:bg-sky-400 transition-colors"
        >
          Run
        </button>
      </div>
    </form>
  );
}
