// Genera los íconos de Android de Costales Tienda (adaptable: fondo + primer plano; y los antiguos cuadrado y redondo) a partir de
// icon/*.svg con el Chromium de Playwright. Uso: node scripts/build-app-icon.mjs [carpeta-de-vista-previa]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ICON = path.join(ROOT, 'icon');
const RES = path.join(ROOT, 'android/app/src/main/res');
const fg = fs.readFileSync(path.join(ICON, 'icon-foreground.svg'), 'utf8');
const bg = fs.readFileSync(path.join(ICON, 'icon-background.svg'), 'utf8');
const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

const browser = await chromium.launch();
const page = await browser.newPage();
async function render(html, size, file) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${html}</body></html>`);
  await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
}
const layer = (svg, size) => `<div style="position:absolute;inset:0;width:${size}px;height:${size}px">${svg.replace(/width="432" height="432"/, `width="${size}" height="${size}"`)}</div>`;
/** Ícono antiguo: las dos capas recortadas (el contenido de 108 dp se escala a 48 dp, como hace Android). */
const legacy = (size, round) => {
  const full = Math.round(size * 108 / 72);
  const off = -(full - size) / 2;
  return `<div style="position:relative;width:${size}px;height:${size}px;overflow:hidden;border-radius:${round ? '50%' : `${size * 0.22}px`}">
    <div style="position:absolute;left:${off}px;top:${off}px;width:${full}px;height:${full}px">${layer(bg, full)}${layer(fg, full)}</div></div>`;
};
for (const [d, k] of Object.entries(DENS)) {
  const dir = path.join(RES, `mipmap-${d}`);
  await render(layer(fg, 108 * k), 108 * k, path.join(dir, 'ic_launcher_foreground.png'));
  await render(layer(bg, 108 * k), 108 * k, path.join(dir, 'ic_launcher_background.png'));
  await render(legacy(48 * k, false), 48 * k, path.join(dir, 'ic_launcher.png'));
  await render(legacy(48 * k, true), 48 * k, path.join(dir, 'ic_launcher_round.png'));
}
const preview = process.argv[2];
if (preview) {
  await render(`<div style="display:flex;gap:40px;padding:40px;background:#e5e7eb;width:900px;height:340px;align-items:center">
    ${legacy(256, false)}${legacy(256, true)}<div style="width:256px;height:256px;border-radius:40% 40% 40% 40%;overflow:hidden;position:relative">${layer(bg, 384).replace('inset:0', 'left:-64px;top:-64px')}${layer(fg, 384).replace('inset:0', 'left:-64px;top:-64px')}</div></div>`, 980, path.join(preview, 'icon-preview.png'));
}
await browser.close();
console.log('íconos generados');
