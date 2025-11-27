import React, { useState, useRef } from "react";
import OutputList from "./OutputList.jsx";
import ThemeToggle from "./ThemeToggle.jsx";
import { runCommand } from "../ipc.js";

let sessionCounter = 1;

function createNewSession() {
  return {
    id: String(sessionCounter++),
    title: "New terminal",
    outputs: [],
  };
}

function deriveTitleFromCommand(input) {
  const words = input.trim().split(/\s+/).slice(0, 3);
  if (!words.length) return "New terminal";
  const raw = words.join(" ");
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export default function TerminalLayout({ theme, onThemeChange }) {
  const [sessions, setSessions] = useState(() => [createNewSession()]);
  const [activeSessionId, setActiveSessionId] = useState("1");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentInput, setCurrentInput] = useState("");

  const hiddenInputRef = useRef(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];

  const handleRun = async (input) => {
    if (!input.trim() || !activeSession) return;
    const pendingId = Date.now().toString();

    setSessions((prev) =>
      prev.map((session) =>
        session.id === activeSessionId
          ? {
              ...session,
              title:
                session.outputs.length === 0
                  ? deriveTitleFromCommand(input)
                  : session.title,
              outputs: [
                ...session.outputs,
                {
                  id: pendingId,
                  command: input,
                  output: "Running…",
                  status: "pending",
                },
              ],
            }
          : session
      )
    );

    const res = await runCommand(input);

    setSessions((prev) =>
      prev.map((session) =>
        session.id !== activeSessionId
          ? session
          : {
              ...session,
              outputs: session.outputs.map((item) =>
                item.id === pendingId
                  ? {
                      ...item,
                      output: res.output,
                      status: res.ok ? "success" : "error",
                      timestamp: res.timestamp,
                    }
                  : item
              ),
            }
      )
    );
  };

  const handleNewSession = () => {
    const next = createNewSession();
    setSessions((prev) => [next, ...prev]);
    setActiveSessionId(next.id);
  };

  const handleSelectSession = (id) => {
    setActiveSessionId(id);
  };

  const filteredSessions = sessions.filter((session) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return session.title.toLowerCase().includes(q);
  });

  let bgClass = "glass-bg";
  if (theme === "midnight") bgClass = "glass-bg";
  else if (theme === "frost") bgClass = "light-glass-bg"; // Nova
  else if (theme === "ocean") bgClass = "theme-ocean-bg";
  else if (theme === "green") bgClass = "theme-green-bg";

  const glassClass = `${bgClass} text-slate-100`;

  let sidebarBgClass = "";
  if (theme === "ocean") sidebarBgClass = "sidebar-ocean-bg";

  const sidebarWidth = isSidebarCollapsed ? "w-16" : "w-64";

  return (
    <div
      className={`${glassClass} w-full h-full flex flex-col overflow-hidden`}
    >
      <div className="flex flex-1 overflow-hidden">
        <aside
          className={`${sidebarWidth} ${sidebarBgClass} border-r border-white/10 px-3 py-3 text-xs flex flex-col gap-3 transition-all duration-200`}
        >
          <div className="flex items-center justify-between">
            {isSidebarCollapsed ? (
              <button
                type="button"
                className="w-8 h-8 flex items-center justify-center ml-1 rounded-lg border border-white/15 text-slate-300/80 hover:bg-white/5 transition-colors"
                onClick={() => setIsSidebarCollapsed(false)}
                title="Expand sidebar"
              >
                <div className="w-4 h-4 rounded-full border border-slate-400/80 flex items-center justify-center">
                  <div className="w-1/2 h-[60%] border-r border-slate-400/80" />
                </div>
              </button>
            ) : (
              <>
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                  Echo
                </span>
                <button
                  type="button"
                  className="w-7 h-7 flex items-center justify-center rounded-md border border-white/15 text-slate-300/80 hover:bg-white/5 transition-colors"
                  onClick={() => setIsSidebarCollapsed(true)}
                  title="Collapse sidebar"
                >
                  <div className="w-3.5 h-3.5 rounded-full border border-slate-400/80 flex items-center justify-center">
                    <div className="w-1/2 h-[60%] border-r border-slate-400/80" />
                  </div>
                </button>
              </>
            )}
          </div>

          {!isSidebarCollapsed ? (
            <>
              <button
                type="button"
                onClick={handleNewSession}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] transition-colors"
              >
                <span className="text-base leading-none">＋</span>
                <span>New terminal</span>
              </button>

              <div className="relative">
                <span className="absolute left-2 top-1.5 text-[11px] text-slate-400">
                  🔍
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search terminals"
                  className="w-full pl-6 pr-2 py-1.5 rounded-lg bg-white/5 border border-white/10 text-[11px] placeholder:text-slate-500 outline-none focus:border-sky-400/70"
                />
              </div>
              <div className="text-[10px] uppercase tracking-[0.16em] text-slate-400 mt-1">
                Your terminals
              </div>

              <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                {filteredSessions.map((session) => {
                  const isActive = session.id === activeSession.id;
                  return (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => handleSelectSession(session.id)}
                      className={`w-full text-left px-2 py-1.5 rounded-lg text-[11px] truncate ${
                        isActive
                          ? "bg-white/10 text-slate-50"
                          : "text-slate-200/80 hover:bg-white/5"
                      }`}
                    >
                      {session.title}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleNewSession}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-white/15 text-slate-200/80 hover:bg-white/5"
                title="New terminal"
              >
                <span className="text-base leading-none">＋</span>
              </button>
              <button
                type="button"
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-white/15 text-slate-200/80 hover:bg-white/5"
                title="Search terminals"
              >
                <span className="text-sm leading-none">🔍</span>
              </button>
              <div className="mt-2 flex-1 flex flex-col items-center gap-1 overflow-y-auto">
                {sessions.map((session) => {
                  const isActive = session.id === activeSession.id;
                  return (
                    <button
                      key={session.id}
                      type="button"
                      onClick={() => handleSelectSession(session.id)}
                      className={`w-7 h-7 rounded-lg border border-white/15 flex items-center justify-center text-[10px] ${
                        isActive ? "bg-white/20" : "bg-transparent"
                      }`}
                      title={session.title}
                    >
                      <span className="leading-none">⌘</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>

        <main
          className="flex-1 flex flex-col relative"
          onClick={() => hiddenInputRef.current?.focus()}
        >
          <div className="absolute top-4 right-8 z-10">
            <ThemeToggle theme={theme} onChange={onThemeChange} />
          </div>

          <div className="flex-1 overflow-y-auto px-0 pt-4 pb-2">
            <OutputList outputs={activeSession?.outputs || []} />
          </div>

          <div className="px-2 pb-4  pt-4 flex items-center font-mono text-[13px] text-slate-100 border-t border-white/10">
            <div className="flex-1">
              <span className="text-emerald-300">user</span>
              <span className="text-slate-500">@</span>
              <span className="text-sky-300">echo</span>
              <span className="text-slate-500"> </span>
              <span className="text-indigo-300">~</span>
              <span className="text-slate-500"> </span>
              <span className="text-emerald-300">%</span>
              {currentInput && (
                <span className="text-slate-100"> {currentInput}</span>
              )}
              <span className="terminal-cursor ml-1" />
            </div>
          </div>

          <input
            ref={hiddenInputRef}
            className="absolute opacity-0 pointer-events-none"
            autoFocus
            value={currentInput}
            onChange={(e) => setCurrentInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const value = currentInput.trimEnd();
                if (value) {
                  handleRun(value);
                }
                setCurrentInput("");
              }
            }}
          />
        </main>
      </div>
    </div>
  );
}
