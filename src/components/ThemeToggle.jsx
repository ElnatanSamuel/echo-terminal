import React from "react";

export default function ThemeToggle({ theme, onChange }) {
  return (
    <div className="flex items-center gap-2 text-[11px]">
      <button
        type="button"
        onClick={() => onChange("midnight")}
        className={`px-2 py-1 rounded-full border text-xs ${
          theme === "midnight"
            ? "border-sky-400 text-sky-200 bg-sky-400/10"
            : "border-white/15 text-slate-200/80"
        }`}
      >
        Midnight
      </button>
      <button
        type="button"
        onClick={() => onChange("frost")}
        className={`px-2 py-1 rounded-full border text-xs ${
          theme === "frost"
            ? "border-purple-400 text-purple-100 bg-purple-500/30"
            : "border-white/15 text-slate-200/80"
        }`}
      >
        Nova
      </button>
      <button
        type="button"
        onClick={() => onChange("ocean")}
        className={`px-2 py-1 rounded-full border text-xs ${
          theme === "ocean"
            ? "border-sky-400 text-sky-100 bg-sky-500/20"
            : "border-white/15 text-slate-200/80"
        }`}
      >
        Ocean
      </button>
      <button
        type="button"
        onClick={() => onChange("green")}
        className={`px-2 py-1 rounded-full border text-xs ${
          theme === "green"
            ? "border-emerald-400 text-emerald-100 bg-emerald-500/20"
            : "border-white/15 text-slate-200/80"
        }`}
      >
        Green
      </button>
    </div>
  );
}
