process.env.SC_CAPTURE = '1';
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
require('../src/main.cjs');
app.whenReady().then(async () => {
  for (let i=0;i<60;i++) {
    const win=BrowserWindow.getAllWindows()[0];
    if (win && !win.webContents.isLoading() && win.webContents.getURL().includes('/desktop')) {
      await new Promise(resolve=>setTimeout(resolve,1200));
      const image=await win.webContents.capturePage();
      fs.writeFileSync('preview.png',image.toPNG()); app.quit(); return;
    }
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  app.quit();
});
