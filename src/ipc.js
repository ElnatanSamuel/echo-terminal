export async function runCommand(input) {
  if (!window.echoAPI?.runCommand) {
    console.warn("echoAPI not available");
    return {
      ok: false,
      command: input,
      output: "IPC not available",
      timestamp: new Date().toISOString(),
    };
  }

  return window.echoAPI.runCommand(input);
}
