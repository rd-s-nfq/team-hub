// RDR Coding · logo (chip con RDR). Genera todos los iconos desde un solo dibujo:
//   vscode/media/icono.svg   barra de actividad de VS Code (un color: currentColor)
//   vscode/media/icono.png   icono del plugin (128 px)
//   vscode/media/chip.png    pestaña del panel (solo el chip)
//   build/icono.ico          icono del .exe (16, 32, 48 y 256 px)
//   web/logo.svg             el icono completo (con su fondo)
//   web/favicon.svg          solo el chip (pestaña del navegador: se ve más grande)
// La marca de la cabecera (web/comun.js, Marca) es el mismo chip sin fondo y con los colores del tema.
// Las letras RDR son trazos (no texto): se ven igual sin depender de ninguna fuente.
//   NODE_PATH=$(npm root -g) node build/logo.js      (necesita Playwright para los PNG)
"use strict";
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
const C = { midnight: "#070E46", electric: "#001391", serene: "#85C8FF", sand: "#F7F8F8", canary: "#FFE761" };

// R, D, R en una caja de 34 × 13 (origen arriba a la izquierda).
const LETRAS = "M0 13V0h5a3.5 3.5 0 0 1 0 7H0M4.5 7l4.5 6" +
  "M12 0h3.5a6 6.5 0 0 1 0 13H12Z" +
  "M25 13V0h5a3.5 3.5 0 0 1 0 7h-5M29.5 7l4.5 6";

function chip({ fondo = true } = {}) {
  const x0 = 34, size = 60, paso = size / 5;
  let pins = "";
  for (let k = 1; k <= 4; k++) {
    const p = x0 + paso * k;
    pins += `M${p} ${x0 - 12}v9M${p} ${x0 + size + 3}v9M${x0 - 12} ${p}h9M${x0 + size + 3} ${p}h9`;
  }
  return (fondo ? `<rect width="128" height="128" rx="28" fill="${C.midnight}"/>` : "") +
    `<path d="${pins}" stroke="${C.serene}" stroke-width="4.5" stroke-linecap="round"/>` +
    `<rect x="${x0}" y="${x0}" width="${size}" height="${size}" rx="10" fill="${C.electric}" stroke="${C.serene}" stroke-width="3"/>` +
    `<circle cx="${x0 + 10}" cy="${x0 + 10}" r="3.6" fill="${C.canary}"/>` +
    `<path d="${LETRAS}" transform="translate(47 57.5)" fill="none" stroke="${C.sand}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
}

const color = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">${chip()}</svg>`;
// Solo el chip, recortado a sus patas: para tamaños pequeños.
const soloChip = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 20 88 88">${chip({ fondo: false })}</svg>`;

// Barra de actividad: un solo color, chip, patas y RDR.
// Barra de actividad: el chip ocupa casi todo el cuadro para que RDR se distinga a 24 px.
let pins24 = "";
for (const p of [8, 12, 16]) pins24 += `M${p} .9v2.1M${p} 21v2.1M.9 ${p}h2.1M21 ${p}h2.1`;
const mono = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">` +
  `<rect x="4" y="4" width="16" height="16" rx="2.8" stroke-width="1.5"/>` +
  `<path d="${pins24}" stroke-width="1.4" stroke-linecap="round"/>` +
  `<path d="${LETRAS}" transform="translate(5.9 9.65) scale(.36)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function ico(pngs) {
  // ICO con PNG dentro (Windows Vista o superior).
  const cab = Buffer.alloc(6 + 16 * pngs.length);
  cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(pngs.length, 4);
  let off = cab.length;
  pngs.forEach(([tam, datos], i) => {
    const e = 6 + 16 * i;
    cab.writeUInt8(tam >= 256 ? 0 : tam, e); cab.writeUInt8(tam >= 256 ? 0 : tam, e + 1);
    cab.writeUInt16LE(1, e + 4); cab.writeUInt16LE(32, e + 6);
    cab.writeUInt32LE(datos.length, e + 8); cab.writeUInt32LE(off, e + 12);
    off += datos.length;
  });
  return Buffer.concat([cab, ...pngs.map(([, d]) => d)]);
}

(async () => {
  fs.writeFileSync(path.join(RAIZ, "web", "logo.svg"), color + "\n");
  fs.writeFileSync(path.join(RAIZ, "web", "favicon.svg"), soloChip + "\n");
  fs.writeFileSync(path.join(RAIZ, "vscode", "media", "icono.svg"), mono + "\n");
  const { chromium } = require("playwright");
  const nav = await chromium.launch();
  const png = async (tam, svg = color) => {
    const p = await nav.newPage({ viewport: { width: tam, height: tam }, deviceScaleFactor: 1 });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${tam}" height="${tam}" `)}</body></html>`);
    const b = await p.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: tam, height: tam } });
    await p.close();
    return b;
  };
  fs.writeFileSync(path.join(RAIZ, "vscode", "media", "icono.png"), await png(128));
  // Pestaña del panel en VS Code (16 px): solo el chip, que se ve más grande.
  fs.writeFileSync(path.join(RAIZ, "vscode", "media", "chip.png"), await png(64, soloChip));
  const tams = [16, 32, 48, 256];
  const imgs = [];
  for (const t of tams) imgs.push([t, await png(t)]);
  fs.writeFileSync(path.join(RAIZ, "build", "icono.ico"), ico(imgs));
  await nav.close();
  console.log("Listo: web/logo.svg, web/favicon.svg, vscode/media/icono.svg, vscode/media/icono.png y build/icono.ico");
})().catch((e) => { console.error(e); process.exit(1); });
