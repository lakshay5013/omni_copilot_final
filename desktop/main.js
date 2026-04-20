const { app, BrowserWindow, dialog, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs/promises");
const http = require("http");
const { spawn } = require("child_process");

const projectRoot = path.resolve(__dirname, "..");
const backendDir = path.join(projectRoot, "backend");
const frontendDir = path.join(projectRoot, "frontend");
const driveRoot = path.resolve(process.env.DRIVE_ACCESS_ROOT || "D:\\");

const isDev = !app.isPackaged;
const backendUrl = "http://localhost:5000/api/health";
const frontendUrl = "http://localhost:5173";
const electronDataDir = path.join(projectRoot, ".electron-data");

app.setPath("userData", electronDataDir);
app.setPath("cache", path.join(electronDataDir, "Cache"));

let backendProcess = null;
let frontendProcess = null;

function runNpmScript(cwd, scriptName) {
  const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
  return spawn(npmCmd, ["run", scriptName], {
    cwd,
    shell: false,
    stdio: "inherit",
    env: {
      ...process.env,
      DRIVE_ACCESS_ROOT: driveRoot
    }
  });
}

function checkUrl(url) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      resolve(res.statusCode >= 200 && res.statusCode < 500);
      req.destroy();
    });

    req.on("error", () => resolve(false));
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function waitForUrl(url, timeoutMs = 60000) {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    const ok = await checkUrl(url);
    if (ok) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 750));
  }

  throw new Error(`Timed out waiting for ${url}`);
}

async function ensureServices() {
  const backendAlive = await checkUrl(backendUrl);
  if (!backendAlive) {
    backendProcess = runNpmScript(backendDir, isDev ? "dev" : "start");
  }

  if (isDev) {
    const frontendAlive = await checkUrl(frontendUrl);
    if (!frontendAlive) {
      frontendProcess = runNpmScript(frontendDir, "dev");
    }
  }

  await waitForUrl(backendUrl, 90000);
  if (isDev) {
    await waitForUrl(frontendUrl, 90000);
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 720,
    backgroundColor: "#020617",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.js")
    }
  });

  if (isDev) {
    win.loadURL(frontendUrl);
  } else {
    win.loadFile(path.join(frontendDir, "dist", "index.html"));
  }
}

function resolveDriveScopePath(requestedPath) {
  const clean = String(requestedPath || "").trim();
  if (!clean) {
    throw new Error("D drive relative path is required");
  }

  const resolved = path.isAbsolute(clean) ? path.resolve(clean) : path.resolve(driveRoot, clean);
  const normalizedResolved = resolved.toLowerCase();
  const normalizedRoot = driveRoot.toLowerCase();

  if (normalizedResolved !== normalizedRoot && !normalizedResolved.startsWith(`${normalizedRoot}${path.sep}`)) {
    throw new Error("Path is outside D drive scope");
  }

  return resolved;
}

ipcMain.handle("desktop:pick-file", async () => {
  const result = await dialog.showOpenDialog({
    defaultPath: driveRoot,
    properties: ["openFile"],
    title: "Select a D drive file"
  });

  if (result.canceled || !result.filePaths.length) {
    return { canceled: true };
  }

  const selected = result.filePaths[0];
  const normalizedSelected = path.resolve(selected).toLowerCase();
  const normalizedRoot = driveRoot.toLowerCase();
  if (normalizedSelected !== normalizedRoot && !normalizedSelected.startsWith(`${normalizedRoot}${path.sep}`)) {
    throw new Error("Only D drive files are allowed");
  }

  return {
    canceled: false,
    absolutePath: selected,
    relativePath: path.relative(driveRoot, selected).replace(/\\/g, "/")
  };
});

ipcMain.handle("desktop:read-file", async (_event, desktopRelativePath) => {
  const fullPath = resolveDriveScopePath(desktopRelativePath);
  const stat = await fs.stat(fullPath);

  if (!stat.isFile()) {
    throw new Error("Provided path is not a file");
  }

  if (stat.size > 15 * 1024 * 1024) {
    throw new Error("File too large. Max allowed is 15MB");
  }

  const content = await fs.readFile(fullPath, "utf-8");
  return {
    path: path.relative(driveRoot, fullPath).replace(/\\/g, "/"),
    size: stat.size,
    content
  };
});

app.whenReady().then(async () => {
  try {
    await ensureServices();
    createWindow();
  } catch (error) {
    dialog.showErrorBox("Omni Desktop startup failed", String(error));
    app.quit();
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

function shutdownProcess(child) {
  if (child && !child.killed) {
    child.kill();
  }
}

app.on("window-all-closed", () => {
  shutdownProcess(frontendProcess);
  shutdownProcess(backendProcess);
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  shutdownProcess(frontendProcess);
  shutdownProcess(backendProcess);
});
