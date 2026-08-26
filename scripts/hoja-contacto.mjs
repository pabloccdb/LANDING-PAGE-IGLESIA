/**
 * Arma hojas de contacto numeradas con las fotos descargadas, para elegir
 * cuáles entran al sitio sin tener que abrirlas una por una.
 *
 * Escribe `fotos/hoja-contacto-N.jpg` con el número de cada foto encima.
 *
 * Uso:  node scripts/hoja-contacto.mjs
 */

import sharp from 'sharp';
import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGEN = path.join(RAIZ, 'fotos', 'originales');
const SALIDA = path.join(RAIZ, 'fotos');

const CELDA = 360;
const COLS = 4;
const FILAS = 4;
const POR_HOJA = COLS * FILAS;

async function main() {
  const archivos = (await readdir(ORIGEN))
    .filter((f) => /\.jpg$/i.test(f))
    .sort();

  console.log(`${archivos.length} fotos`);

  for (let h = 0; h * POR_HOJA < archivos.length; h++) {
    const tanda = archivos.slice(h * POR_HOJA, (h + 1) * POR_HOJA);
    const filas = Math.ceil(tanda.length / COLS);
    const capas = [];

    for (let i = 0; i < tanda.length; i++) {
      const numero = tanda[i].match(/(\d+)/)?.[1] ?? '?';
      const left = (i % COLS) * CELDA;
      const top = Math.floor(i / COLS) * CELDA;

      capas.push({
        input: await sharp(path.join(ORIGEN, tanda[i]))
          .resize(CELDA, CELDA, { fit: 'cover' })
          .toBuffer(),
        left,
        top,
      });

      // El número va sobre una banda oscura para que se lea sobre cualquier
      // foto, clara u oscura.
      const etiqueta = Buffer.from(
        `<svg width="${CELDA}" height="52">
           <rect width="86" height="52" fill="#0b1f3d" fill-opacity="0.92"/>
           <text x="14" y="36" font-family="Arial, sans-serif" font-size="30"
                 font-weight="bold" fill="#ffffff">${numero}</text>
         </svg>`
      );
      capas.push({ input: etiqueta, left, top });
    }

    const salida = path.join(SALIDA, `hoja-contacto-${h + 1}.jpg`);
    await sharp({
      create: {
        width: COLS * CELDA,
        height: filas * CELDA,
        channels: 3,
        background: '#ffffff',
      },
    })
      .composite(capas)
      .jpeg({ quality: 82 })
      .toFile(salida);

    console.log(`${path.basename(salida)}  (${tanda.length} fotos)`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
