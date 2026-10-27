// Proceso principal de Electron: abre nuestra app Next.js en una ventana propia
// y habilita la captura de pantalla nativa (getDisplayMedia) + audio del sistema.
const { app, BrowserWindow, session, desktopCapturer } = require("electron");
const path = require("path");

// En dev cargamos el server de Next (localhost:3000). En producción, lo mismo
// (hay que tener el server corriendo con `next start`). Ver README.
const START_URL = process.env.ELECTRON_START_URL || "http://localhost:3000";

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    backgroundColor: "#0f1020",
    title: "RecoLoom",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadURL(START_URL);
}

app.whenReady().then(() => {
  // Habilita getDisplayMedia dentro de Electron: concede la pantalla principal.
  // En Windows `audio: "loopback"` captura el audio del sistema.
  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    desktopCapturer
      .getSources({ types: ["screen", "window"] })
      .then((sources) => {
        callback({ video: sources[0], audio: "loopback" });
      })
      .catch(() => callback({}));
  });

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
