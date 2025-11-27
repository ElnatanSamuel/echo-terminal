const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("echoAPI", {
  runCommand: (input) => ipcRenderer.invoke("run-command", input),
});
