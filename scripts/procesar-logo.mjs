/**
 * Convierte el logotipo entregado por la iglesia en assets de sitio.
 *
 * Origen: `logo-fuente/ibba.png`, un PNG con transparencia real donde las
 * letras son blancas. Trae dos defectos que se corrigen aquí:
 *   1. una barra vertical suelta pegada al borde derecho, ajena al logotipo;
 *   2. resolución modesta (609px), insuficiente para un titular a pantalla
 *      completa.
 *
 * El segundo se resuelve vectorizando: las formas son geometría limpia, así
 * que se trazan a SVG y a partir de ahí el logotipo es nítido a cualquier
 * tamaño y pesa unos pocos kilobytes. El SVG usa `currentColor`, de modo que
 * un mismo archivo sirve en blanco sobre azul y en azul sobre claro.
 *
 * Uso:  node scripts/procesar-logo.mjs
 */

import sharp from 'sharp';
import potrace from 'potrace';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGEN = path.join(RAIZ, 'logo-fuente', 'ibba.png');
const DESTINO = path.join(RAIZ, 'public', 'logo');

/** Un píxel cuenta como parte del logotipo a partir de esta opacidad. */
const ALFA_MINIMA = 40;
/**
 * Ancho mínimo en píxeles para que una columna se considere parte del
 * logotipo. Descarta la barra suelta del borde y el ruido de compresión.
 */
const COLUMNA_MINIMA = 3;
/** Hueco horizontal que se interpreta como "aquí termina el logotipo". */
const HUECO_CORTE = 20;

const NAVY = { r: 18, g: 48, b: 92 };

async function main() {
  await mkdir(DESTINO, { recursive: true });

  const original = sharp(ORIGEN).ensureAlpha();
  const { data, info } = await original
    .clone()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const caja = recorteReal(data, info.width, info.height);
  console.log(
    `Origen ${info.width}x${info.height} → recorte ${caja.w}x${caja.h} en (${caja.x}, ${caja.y})`
  );

  // Se recorta y se pasa a negro sobre blanco, que es lo que espera el
  // trazador: sin alfa y con el contraste al máximo.
  const paraTrazar = await sharp(ORIGEN)
    .ensureAlpha()
    .extract({ left: caja.x, top: caja.y, width: caja.w, height: caja.h })
    .extractChannel('alpha')
    .negate()
    .threshold(128)
    .png()
    .toBuffer();

  const svg = await trazar(paraTrazar, caja);
  await writeFile(path.join(DESTINO, 'ibba.svg'), svg, 'utf8');
  console.log(`  ibba.svg (${Math.round(svg.length / 1024)} KB)`);

  // Respaldos en PNG para los sitios donde un SVG no encaja: favicon y la
  // imagen que se ve al compartir el enlace.
  const recortado = sharp(ORIGEN)
    .ensureAlpha()
    .extract({ left: caja.x, top: caja.y, width: caja.w, height: caja.h });

  const lado = Math.max(caja.w, caja.h);
  await recortado
    .clone()
    .extend({
      top: Math.round((lado - caja.h) / 2),
      bottom: lado - caja.h - Math.round((lado - caja.h) / 2),
      left: Math.round((lado - caja.w) / 2),
      right: lado - caja.w - Math.round((lado - caja.w) / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .resize(180, 180)
    .png()
    .toFile(path.join(DESTINO, 'favicon-180.png'));
  console.log('  favicon-180.png');

  await recortado
    .clone()
    .resize({ width: 900, fit: 'inside' })
    .flatten({ background: NAVY })
    .extend({
      top: 200,
      bottom: 200,
      left: 150,
      right: 150,
      background: NAVY,
    })
    .jpeg({ quality: 88 })
    .toFile(path.join(DESTINO, 'og-image.jpg'));
  console.log('  og-image.jpg');
}

/**
 * Calcula el recorte del logotipo real, ignorando lo que cuelga suelto del
 * borde derecho. Se recorren las columnas desde la izquierda y se corta en
 * cuanto aparece un hueco vacío ancho: lo que venga después es el defecto.
 */
function recorteReal(data, width, height) {
  const columnas = new Array(width).fill(0);
  const filas = new Array(height).fill(0);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > ALFA_MINIMA) {
        columnas[x]++;
        filas[y]++;
      }
    }
  }

  const tiene = (x) => columnas[x] >= COLUMNA_MINIMA;

  let minX = columnas.findIndex((_, x) => tiene(x));
  if (minX < 0) throw new Error('El archivo no contiene ningún logotipo.');

  let maxX = minX;
  let hueco = 0;
  for (let x = minX; x < width; x++) {
    if (tiene(x)) {
      maxX = x;
      hueco = 0;
    } else if (++hueco > HUECO_CORTE) {
      break;
    }
  }

  const minY = filas.findIndex((v) => v > 0);
  let maxY = minY;
  for (let y = minY; y < height; y++) {
    // Solo cuentan las filas dentro del rango horizontal ya decidido.
    let hay = false;
    for (let x = minX; x <= maxX && !hay; x++) {
      if (data[(y * width + x) * 4 + 3] > ALFA_MINIMA) hay = true;
    }
    if (hay) maxY = y;
  }

  const margen = 2;
  const x = Math.max(0, minX - margen);
  const y = Math.max(0, minY - margen);
  return {
    x,
    y,
    w: Math.min(width, maxX + margen + 1) - x,
    h: Math.min(height, maxY + margen + 1) - y,
  };
}

/** Traza el mapa de bits a SVG y lo deja listo para heredar el color. */
function trazar(buffer, caja) {
  return new Promise((resolve, reject) => {
    potrace.trace(
      buffer,
      {
        // Umbral alto: las formas ya vienen binarias, no hay que interpretar.
        threshold: 128,
        turdSize: 4, // descarta motas sueltas de menos de 4 px
        optCurve: true,
        optTolerance: 0.2,
        alphaMax: 1,
      },
      (error, resultado) => {
        if (error) return reject(error);

        const limpio = resultado
          // potrace escribe el color a fuego; con currentColor un mismo
          // archivo sirve en blanco sobre azul y en azul sobre claro.
          .replace(/fill="[^"]*"/g, 'fill="currentColor"')
          .replace(/<svg([^>]*)>/, (todo, atributos) => {
            const sinTamano = atributos
              .replace(/\s(width|height)="[^"]*"/g, '')
              .replace(/\sviewBox="[^"]*"/, '');
            return `<svg${sinTamano} viewBox="0 0 ${caja.w} ${caja.h}" role="img" aria-label="Iglesia Bautista Buenos Aires">`;
          });

        resolve(limpio);
      }
    );
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
