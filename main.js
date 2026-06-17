const { app, BrowserWindow, ipcMain, desktopCapturer, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 720,
    title: 'Simple Screen Recorder',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
};

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('get-video-sources', async () => {
  return await desktopCapturer.getSources({
    types: ['window', 'screen'],
    thumbnailSize: { width: 320, height: 180 }
  });
});

ipcMain.handle('show-source-menu', async (event, sources) => {
  const win = BrowserWindow.fromWebContents(event.sender);

  return new Promise(resolve => {
    const menu = Menu.buildFromTemplate(
      sources.map(source => ({
        label: source.name,
        click: () => resolve({ id: source.id, name: source.name })
      }))
    );

    menu.popup({
      window: win,
      callback: () => resolve(null)
    });
  });
});

ipcMain.handle('save-video', async (event, uint8Array) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    buttonLabel: 'Save video',
    defaultPath: `vid-${Date.now()}.webm`,
    filters: [{ name: 'WebM video', extensions: ['webm'] }]
  });

  if (canceled || !filePath) return { canceled: true };

  fs.writeFileSync(filePath, Buffer.from(uint8Array));
  return { canceled: false, filePath };
});

ipcMain.handle('open-video', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: 'Open saved video',
    properties: ['openFile'],
    filters: [{ name: 'Video files', extensions: ['webm', 'mp4', 'mkv', 'avi'] }]
  });

  if (canceled || filePaths.length === 0) return null;
  return filePaths[0];
});
