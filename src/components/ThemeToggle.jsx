import React from "react";

export default function ThemeToggle({ theme, onChange }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <button
        type="button"
        onClick={() => onChange("carbon")}
        className={`px-2 py-1 rounded-full border text-xs ${
          theme === "carbon"
            ? "border-sky-400 text-sky-100 bg-sky-400/20"
            : "border-white/15 text-slate-200/80"
        }`}
      >
        Carbon
      </button>
      <button
        type="button"
        onClick={() => onChange("monoslate")}
        className={`px-2 py-1 rounded-full border text-xs ${
          theme === "monoslate"
            ? "border-cyan-300 text-cyan-100 bg-cyan-400/20"
            : "border-white/15 text-slate-200/80"
        }`}
      >
        MonoSlate
      </button>
      <button
        type="button"
        onClick={() => onChange("obsidian")}
        className={`px-2 py-1 rounded-full border text-xs ${
          theme === "obsidian"
            ? "border-amber-300 text-amber-100 bg-amber-300/20"
            : "border-white/15 text-slate-200/80"
        }`}
      >
        Obsidian
      </button>
      <button
        type="button"
        onClick={() => onChange("deepindigo")}
        className={`px-2 py-1 rounded-full border text-xs ${
          theme === "deepindigo"
            ? "border-indigo-400 text-indigo-100 bg-indigo-500/20"
            : "border-white/15 text-slate-200/80"
        }`}
      >
        Deep Indigo
      </button>
      <button
        type="button"
        onClick={() => onChange("amber")}
        className={`px-2 py-1 rounded-full border text-xs ${
          theme === "amber"
            ? "border-amber-300 text-amber-100 bg-amber-300/20"
            : "border-white/15 text-slate-200/80"
        }`}
      >
        Amber
      </button>
    </div>
  );
}
