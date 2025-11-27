import React from "react";

function PromptLine({ command, status }) {
  const isError = status === "error";
  const symbolColor = isError ? "text-rose-400" : "text-emerald-300";

  return (
    <div className="whitespace-pre-wrap">
      <span className="text-emerald-300">user</span>
      <span className="text-slate-500">@</span>
      <span className="text-sky-300">echo</span>
      <span className="text-slate-500"> </span>
      <span className="text-indigo-300">~</span>
      <span className="text-slate-500"> </span>
      <span className={symbolColor}>%</span>
      {command ? <span className="text-slate-100"> {command}</span> : null}
    </div>
  );
}

export default function OutputList({ outputs }) {
  return (
    <div className="h-full w-full px-2 py-6 font-mono text-[13px] text-slate-100">
      <div className="w-full h-full">
        {outputs.length === 0 && (
          <div className="mb-2 text-xs text-slate-500">
            # No commands yet. Try running{" "}
            <span className="mx-1">echo hello</span>
          </div>
        )}

        {outputs.map((item) => (
          <div key={item.id} className="mb-1.5 flex">
            <div className="w-4 flex justify-center pt-1 mr-1 text-slate-500">
              <span className="inline-block w-2 h-2 rounded-full border border-slate-500" />
            </div>
            <div className="flex-1">
              {item.command && (
                <div className="text-slate-200">{item.command}</div>
              )}
              {item.output && (
                <div className="whitespace-pre-wrap text-slate-400 mt-0.5">
                  {item.output}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
