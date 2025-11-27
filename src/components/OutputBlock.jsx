import React from "react";

export default function OutputBlock({ item }) {
  const border =
    item.status === "error"
      ? "border-rose-500/40"
      : item.status === "success"
      ? "border-emerald-500/40"
      : "border-white/10";

  return (
    <div
      className={`rounded-xl border ${border} bg-black/20 backdrop-blur-lg px-4 py-3 text-xs font-mono text-slate-100 whitespace-pre-wrap`}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] text-sky-300/80">❯ {item.command}</span>
        <span className="text-[10px] uppercase tracking-[0.18em] text-slate-400">
          {item.status || "success"}
        </span>
      </div>
      <div className="text-[11px] text-slate-100/90">{item.output}</div>
    </div>
  );
}
