/**
 * Best Configs4Games — Electron shell.
 * Spawns the Next.js standalone server locally and loads it in a desktop window.
 */
const { app, BrowserWindow, shell, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const net = require("net");
const { spawn } = require("child_process");

const DEV_URL = process.env.BCG_DEV_URL || "http://127.0.0.1:3000";
const PREFERRED_PORT = Number(process.env.BCG_PORT || 4173);

/** @type {import('electron').BrowserWindow | null} */
let mainWindow = null;
/** @type {import('child_process').ChildProcess | null} */
let serverProcess = null;
let serverPort = PREFERRED_PORT;

function isDev() {
  return !app.isPackaged || process.env.BCG_DESKTOP_DEV === "1";
}

function standaloneRoot() {
  if (isDev()) {
    // Prefer a freshly packed standalone when developing the shell.
    const candidates = [
      path.join(__dirname, "..", ".next", "standalone"),
      path.join(process.cwd(), ".next", "standalone"),
    ];
    for (const c of candidates) {
      if (fs.existsSync(path.join(c, "server.js"))) return c;
    }
    return null;
  }
  return path.join(process.resourcesPath, "standalone");
}

function findFreePort(start) {
  return new Promise((resolve, reject) => {
    const tryPort = (port, attemptsLeft) => {
      const server = net.createServer();
      server.unref();
      server.on("error", () => {
        if (attemptsLeft <= 0) reject(new Error("No free port for BCG server"));
        else tryPort(port + 1, attemptsLeft - 1);
      });
      server.listen(port, "127.0.0.1", () => {
        const addr = server.address();
        const chosen = typeof addr === "object" && addr ? addr.port : port;
        server.close(() => resolve(chosen));
      });
    };
    tryPort(start, 40);
  });
}

function waitForHttp(url, timeoutMs = 45000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          resolve();
          return;
        }
        retry();
      });
      req.on("error", retry);
      req.setTimeout(2000, () => {
        req.destroy();
        retry();
      });
    };
    const retry = () => {
      if (Date.now() - started > timeoutMs) {
        reject(new Error(`Timed out waiting for ${url}`));
        return;
      }
      setTimeout(tick, 250);
    };
    tick();
  });
}

function startStandaloneServer(root, port) {
  const serverJs = path.join(root, "server.js");
  if (!fs.existsSync(serverJs)) {
    throw new Error(`standalone server.js missing at ${serverJs}`);
  }

  const env = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    PORT: String(port),
    HOSTNAME: "127.0.0.1",
    NODE_ENV: "production",
  };

  const child = spawn(process.execPath, [serverJs], {
    cwd: root,
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });

  child.stdout?.on("data", (buf) => {
    if (process.env.BCG_DESKTOP_DEBUG) process.stdout.write(`[server] ${buf}`);
  });
  child.stderr?.on("data", (buf) => {
    if (process.env.BCG_DESKTOP_DEBUG) process.stderr.write(`[server] ${buf}`);
  });
  child.on("exit", (code, signal) => {
    if (process.env.BCG_DESKTOP_DEBUG) {
      console.error(`BCG server exited code=${code} signal=${signal}`);
    }
  });

  return child;
}

async function resolveAppUrl() {
  if (isDev() && process.env.BCG_USE_DEV_SERVER === "1") {
    await waitForHttp(DEV_URL).catch(() => {
      throw new Error(
        `Dev server not reachable at ${DEV_URL}. Run \`npm run dev\` or omit BCG_USE_DEV_SERVER.`,
      );
    });
    return DEV_URL;
  }

  const root = standaloneRoot();
  if (!root) {
    throw new Error(
      "Next.js standalone build not found. Run `npm run build` first.",
    );
  }

  serverPort = await findFreePort(PREFERRED_PORT);
  serverProcess = startStandaloneServer(root, serverPort);
  const url = `http://127.0.0.1:${serverPort}`;
  await waitForHttp(url);
  return url;
}

function createWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: "#121418",
    autoHideMenuBar: true,
    title: "Best Configs4Games",
    icon: path.join(__dirname, "icons", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url: target }) => {
    shell.openExternal(target);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, target) => {
    try {
      const allowed = new URL(url);
      const next = new URL(target);
      if (next.origin !== allowed.origin) {
        event.preventDefault();
        shell.openExternal(target);
      }
    } catch {
      event.preventDefault();
    }
  });

  mainWindow.loadURL(url);
}

function stopServer() {
  if (!serverProcess || serverProcess.killed) return;
  try {
    serverProcess.kill("SIGTERM");
  } catch {
    /* ignore */
  }
  serverProcess = null;
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const url = await resolveAppUrl();
      createWindow(url);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      dialog.showErrorBox("Best Configs4Games", message);
      app.quit();
    }
  });

  app.on("window-all-closed", () => {
    stopServer();
    if (process.platform !== "darwin") app.quit();
  });

  app.on("before-quit", () => {
    stopServer();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      resolveAppUrl()
        .then(createWindow)
        .catch((err) => {
          const message = err instanceof Error ? err.message : String(err);
          dialog.showErrorBox("Best Configs4Games", message);
        });
    }
  });
}
