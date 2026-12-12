'use strict';
/**
 * Render build/icon.png (1024×1024) from build/icon.svg.
 *
 * The SVG is the source of truth kept in the repository; the PNG is a
 * build artifact (gitignored, never committed), so every build —
 * local and GitHub Actions, on Linux/Windows/macOS alike — generates
 * it first:
 *
 *   node scripts/make-icon.js
 *
 * Uses @resvg/resvg-js (prebuilt binaries, no display needed), so it
 * works headless on every CI runner. 1024×1024 lets electron-builder
 * derive the Windows .ico and macOS .icns from the same PNG.
 */
const fs = require('node:fs');
const path = require('node:path');
const { Resvg } = require('@resvg/resvg-js');

const svgPath = path.join(__dirname, '..', 'build', 'icon.svg');
const pngPath = path.join(__dirname, '..', 'build', 'icon.png');
const SIZE = 1024;

const svg = fs.readFileSync(svgPath, 'utf8');
const resvg = new Resvg(svg, {
  fitTo: { mode: 'width', value: SIZE },
  background: 'rgba(0,0,0,0)',
});
const png = resvg.render().asPng();
fs.mkdirSync(path.dirname(pngPath), { recursive: true });
fs.writeFileSync(pngPath, png);
console.log('Wrote ' + pngPath + ' (' + SIZE + 'x' + SIZE + ', ' +
  png.length + ' bytes)');
