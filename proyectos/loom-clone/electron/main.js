// Proceso principal de Electron.
// RecoLoom como MENÚ FLOTANTE (estilo Loom): una ventana chica, sin bordes,
// transparente y siempre encima, en una esquina del escritorio. Desde ahí se
// graba la pantalla nativa. La biblioteca/reproductor se abren en ventana normal.
const { app, BrowserWindow, session, desktopCapturer, screen } = require("electron");
const path = require("path");

const START_URL = process.env.ELECTRON_START_URL || "http://localhost:3000";

let controlWin = null;

function createControlWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const W = 340;
  const H = 480;

  controlWin = new BrowserWindow({
    width: W,
    height: H,
    x: workArea.x + workArea.width - W - 24,
    y: workArea.y + 24,
    frame: false,            // sin barra de título
    transparent: true,       // fondo transparente (solo se ve la tarjeta)
    resizable: false,
    alwaysOnTop: true,       // siempre por encima
    skipTaskbar: true,       // no ocupa la barra de tareas
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  controlWin.loadURL(START_URL + "/overlay");

  // Que el panel flotante NO aparezca dentro de la grabación de pantalla.
  controlWin.setContentProtection(true);

  // La biblioteca y los videos se abren en una ventana normal (con marco).
  controlWin.webContents.setWindowOpenHandler(({ url }) => ({
    action: "allow",
    overrideBrowserWindowOptions: {
      frame: true,
      transparent: false,
      alwaysOnTop: false,
      skipTaskbar: false,
      width: 1100,
      height: 800,
      backgroundColor: "#0f1020",
    },
  }));
}

app.whenReady().then(() => {
  // Habilita getDisplayMedia en Electron: concede la pantalla principal.
  // En Windows `audio: "loopback"` captura también el audio del sistema.
  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    desktopCapturer
      .getSources({ types: ["screen"] })
      .then((sources) => callback({ video: sources[0], audio: "loopback" }))
      .catch(() => callback({}));
  });

  createControlWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createControlWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
