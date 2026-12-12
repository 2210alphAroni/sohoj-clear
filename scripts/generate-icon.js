'use strict';
/**
 * Legacy Electron-based icon renderer. Prefer scripts/make-icon.js
 * (node scripts/make-icon.js): headless, cross-platform, 1024×1024,
 * and what CI uses. This file is kept only as a fallback.
 *
 * Render build/icon.png (512×512) from build/icon.svg.
 *
 * The SVG is the source of truth kept in the repository; the PNG is a
 * build artifact (electron-builder needs it for the Linux packages).
 * Uses Electron itself as the renderer, so no extra tools are needed:
 *
 *   npm run icon
 */
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const svgPath = path.join(__dirname, '..', 'build', 'icon.svg');
const pngPath = path.join(__dirname, '..', 'build', 'icon.png');
const SIZE = 512;

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: SIZE,
    height: SIZE,
    show: false,
    frame: false,
    backgroundColor: '#00000000',
    webPreferences: { sandbox: true },
  });
  await win.loadFile(svgPath);
  // Give the renderer a moment to paint before capturing.
  await new Promise((resolve) => setTimeout(resolve, 400));
  const image = await win.webContents.capturePage();
  fs.writeFileSync(pngPath, image.toPNG());
  console.log('Wrote ' + pngPath);
  app.quit();
});
