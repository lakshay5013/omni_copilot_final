const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("omniDesktop", {
  pickDesktopFile: () => ipcRenderer.invoke("desktop:pick-file"),
  readDesktopFile: (desktopRelativePath) => ipcRenderer.invoke("desktop:read-file", desktopRelativePath)
});
