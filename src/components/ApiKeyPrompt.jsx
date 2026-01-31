import React, { useState } from "react";

export default function ApiKeyPrompt({ open, onSave, onCancel }) {
  const [value, setValue] = useState("");

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSave(value.trim());
    setValue("");
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/40 z-20">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl bg-slate-900/95 border border-white/10 px-4 py-3 text-xs text-slate-100 shadow-xl"
      >
        <div className="font-semibold text-[11px] mb-1">
          Gemini API key required
        </div>
        <p className="text-[11px] text-slate-400 mb-2">
          To use Echo's AI command pipeline you need a Google Gemini API key.
          You can create one in the Google AI Studio. Paste it below; it will be
          stored locally on this device.
        </p>
        <input
          type="password"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="GEMINI_API_KEY"
          className="w-full mb-2 px-2 py-1.5 rounded border border-white/15 bg-black/40 text-[11px] outline-none focus:border-sky-400"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-2 py-1 rounded border border-white/15 text-[11px] text-slate-300 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-2 py-1 rounded border border-sky-400 bg-sky-500/20 text-[11px] text-sky-100"
          >
            Save key
          </button>
        </div>
      </form>
    </div>
  );
}
