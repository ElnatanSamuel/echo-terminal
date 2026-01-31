const DANGEROUS_PATTERNS = [
  /rm\s+-rf\s+\/?/i,
  /\brm\s+-rf\b/i,
  /\bsudo\b/i,
  /\bshutdown\b/i,
  /\breboot\b/i,
  /\bdiskutil\b.*eraseDisk/i,
  /\bmkfs\w*\b/i,
  /\bdd\b.*of=\/dev/i,
];

export function isCommandStaticallySafe(command) {
  const cmd = String(command || "").trim();

  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(cmd)) {
      return {
        safe: false,
        reason: `Matched dangerous pattern: ${pattern}`,
      };
    }
  }

  return {
    safe: true,
    reason: "No dangerous patterns detected",
  };
}

export function summarizeStaticSafety(commands) {
  return commands.map((cmd) => {
    const check = isCommandStaticallySafe(cmd);
    return {
      command: cmd,
      staticSafe: check.safe,
      reason: check.reason,
    };
  });
}
