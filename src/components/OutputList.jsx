import React from "react";
import { getThemeTokens } from "../themeTokens.js";

export default function OutputList({ outputs, theme }) {
  const tokens = getThemeTokens(theme);

  return (
    <div
      className="h-full w-full px-2 py-6 font-mono text-[13px]"
      style={{ color: tokens.foreground, userSelect: "text" }}
    >
      <div className="w-full h-full">
        {outputs.length === 0 && (
          <div className="mb-2 text-xs" style={{ color: tokens.dim }}>
            # No commands yet. Try running{" "}
            <span className="mx-1">echo hello</span>
          </div>
        )}

        {outputs.map((item) => {
          const status = item.status || "info";
          const statusColor =
            status === "error"
              ? tokens.error
              : status === "success"
              ? tokens.success
              : status === "warning"
              ? tokens.warning
              : tokens.info;

          const outputColor =
            status === "error"
              ? tokens.error
              : status === "success"
              ? tokens.success
              : tokens.dim;

          return (
            <div key={item.id} className="mb-1.5 flex">
              <div className="w-4 flex justify-center pt-1 mr-1">
                <span
                  className="inline-block w-2 h-2 rounded-full"
                  style={{
                    border: `1px solid ${statusColor}`,
                  }}
                />
              </div>
              <div className="flex-1">
                {item.command && <div>{item.command}</div>}
                {item.output && (
                  <div
                    className="whitespace-pre-wrap mt-0.5"
                    style={{ color: outputColor }}
                  >
                    {item.output}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
