/**
 * Procesa el logotipo original de IBBA.
 *
 * El archivo de origen es un PNG de 24 bits sin canal alfa: las letras son
 * blancas sobre fondo blanco y solo las distingue un contorno gris muy fino
 * (parece un archivo pensado para corte de vinil). Tal cual, colocado sobre
 * azul marino se vería como un rectángulo blanco sólido.
 *
 * Este script reconstruye las formas reales aplicando la regla par-impar:
 *   - se binariza el contorno,
 *   - se etiquetan las regiones blancas conectadas,
 *   - para cada región se cuenta cuántas veces un rayo horizontal cruza el
 *     contorno hasta salir de la imagen,
 *   - cruces impares = dentro de una letra (opaco),
 *     cruces pares  = fondo exterior o contraforma de la b/o/a (transparente).
 *
 * Resultado: letras sólidas con las contraformas y la cruz recortadas, con
 * transparencia real, exportadas en blanco y en azul marino.
 */

import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGEN = path.join(RAIZ, 'AMAMOS A DIOS SERVIMOS A TODOS.png');
const DESTINO = path.join(RAIZ, 'public', 'logo');

/** Por debajo de este brillo un píxel se considera parte del contorno. */
const UMBRAL_CONTORNO = 235;
/** Margen alrededor del recorte, en porcentaje del lado mayor. */
const MARGEN = 0.04;

const COLORES = {
  blanco: { r: 255, g: 255, b: 255 },
  navy: { r: 18, g: 48, b: 92 }, // --navy-900
};

async function main() {
  await mkdir(DESTINO, { recursive: true });

  const imagen = sharp(ORIGEN);
  const { width, height } = await imagen.metadata();
  const gris = await imagen.clone().greyscale().raw().toBuffer();

  console.log(`Origen: ${width}x${height}`);

  const total = width * height;
  const esContorno = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    if (gris[i] < UMBRAL_CONTORNO) esContorno[i] = 1;
  }

  const opaco = marcarOpacos(esContorno, width, height);
  engrosarTrazosFinos(opaco, width, height);
  const caja = calcularRecorte(opaco, width, height);
  console.log(`Recorte: ${caja.w}x${caja.h} en (${caja.x}, ${caja.y})`);

  for (const [nombre, color] of Object.entries(COLORES)) {
    const rgba = componer(opaco, width, caja, color);
    const base = sharp(rgba, {
      raw: { width: caja.w, height: caja.h, channels: 4 },
    });

    for (const ancho of [1600, 800, 400]) {
      const salida = path.join(DESTINO, `ibba-${nombre}-${ancho}.png`);
      await base
        .clone()
        .resize({ width: ancho, fit: 'inside', withoutEnlargement: true })
        .png({ compressionLevel: 9 })
        .toFile(salida);
      console.log(`  ${path.basename(salida)}`);
    }
  }

  // Favicon: la "i" con la cruz sola no se lee a 32px, así que se usa el
  // wordmark completo en azul sobre fondo transparente, cuadrado.
  const lado = Math.max(caja.w, caja.h);
  await sharp(componer(opaco, width, caja, COLORES.navy), {
    raw: { width: caja.w, height: caja.h, channels: 4 },
  })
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

  // Imagen para cuando alguien comparte el enlace en WhatsApp o Facebook:
  // logotipo blanco sobre azul marino, que es la combinación de la marca.
  await sharp(componer(opaco, width, caja, COLORES.blanco), {
    raw: { width: caja.w, height: caja.h, channels: 4 },
  })
    .resize({ width: 1000, fit: 'inside' })
    .flatten({ background: COLORES.navy })
    .extend({
      top: 180,
      bottom: 180,
      left: 100,
      right: 100,
      background: COLORES.navy,
    })
    .jpeg({ quality: 88 })
    .toFile(path.join(DESTINO, 'og-image.jpg'));

  console.log('  favicon-180.png\n  og-image.jpg\nListo.');
}

/**
 * Devuelve un mapa de píxeles opacos: contorno + regiones con paridad impar.
 */
function marcarOpacos(esContorno, width, height) {
  const opaco = new Uint8Array(esContorno); // el contorno siempre es opaco
  const visitado = new Uint8Array(width * height);
  const pila = new Int32Array(width * height);

  for (let inicio = 0; inicio < width * height; inicio++) {
    if (esContorno[inicio] || visitado[inicio]) continue;

    // Paridad de la región: cruces de contorno hacia el borde izquierdo.
    const y = (inicio / width) | 0;
    const x = inicio - y * width;
    const dentro = contarCruces(esContorno, width, x, y) % 2 === 1;

    // Inundación 4-conexa de toda la región.
    let tope = 0;
    pila[tope++] = inicio;
    visitado[inicio] = 1;

    const empujar = (q) => {
      if (!visitado[q] && !esContorno[q]) {
        visitado[q] = 1;
        pila[tope++] = q;
      }
    };

    while (tope > 0) {
      const p = pila[--tope];
      if (dentro) opaco[p] = 1;

      const py = (p / width) | 0;
      const px = p - py * width;

      if (px > 0) empujar(p - 1);
      if (px < width - 1) empujar(p + 1);
      if (py > 0) empujar(p - width);
      if (py < height - 1) empujar(p + width);
    }
  }

  return opaco;
}

/**
 * El punto de la "i" es un círculo con una cruz dibujados a trazo fino. Junto
 * a unas letras de palo muy pesadas se ve desbalanceado, y al reducir el
 * logotipo a 400px los trazos casi desaparecen. Se engrosan por dilatación,
 * solo los componentes claramente más ligeros que el conjunto.
 */
function engrosarTrazosFinos(opaco, width, height) {
  const componentes = etiquetarComponentes(opaco, width, height);
  let areaTotal = 0;
  for (let i = 0; i < opaco.length; i++) areaTotal += opaco[i];

  for (const comp of componentes) {
    const ancho = comp.maxX - comp.minX + 1;
    const alto = comp.maxY - comp.minY + 1;
    const densidad = comp.area / (ancho * alto);

    // Trazo fino: ocupa poco del total y llena poco de su propia caja.
    if (comp.area > areaTotal * 0.02 || densidad > 0.45) continue;

    const radio = Math.max(1, Math.round(Math.max(ancho, alto) * 0.055));
    dilatar(opaco, width, height, comp, radio);
  }
}

function etiquetarComponentes(opaco, width, height) {
  const visitado = new Uint8Array(width * height);
  const pila = new Int32Array(width * height);
  const componentes = [];

  for (let inicio = 0; inicio < width * height; inicio++) {
    if (!opaco[inicio] || visitado[inicio]) continue;

    const comp = { area: 0, minX: width, minY: height, maxX: 0, maxY: 0 };
    let tope = 0;
    pila[tope++] = inicio;
    visitado[inicio] = 1;

    while (tope > 0) {
      const p = pila[--tope];
      const py = (p / width) | 0;
      const px = p - py * width;

      comp.area++;
      if (px < comp.minX) comp.minX = px;
      if (px > comp.maxX) comp.maxX = px;
      if (py < comp.minY) comp.minY = py;
      if (py > comp.maxY) comp.maxY = py;

      // 8-conexa: los trazos diagonales del círculo se romperían con 4-conexa.
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = px + dx;
          const ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const q = ny * width + nx;
          if (opaco[q] && !visitado[q]) {
            visitado[q] = 1;
            pila[tope++] = q;
          }
        }
      }
    }

    componentes.push(comp);
  }

  return componentes;
}

/** Dilatación cuadrada separable, acotada a la caja del componente. */
function dilatar(opaco, width, height, comp, radio) {
  const x0 = Math.max(0, comp.minX - radio);
  const y0 = Math.max(0, comp.minY - radio);
  const x1 = Math.min(width - 1, comp.maxX + radio);
  const y1 = Math.min(height - 1, comp.maxY + radio);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;

  const origen = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      origen[y * w + x] = opaco[(y + y0) * width + (x + x0)];
    }
  }

  const paso = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let d = -radio; d <= radio && !v; d++) {
        const nx = x + d;
        if (nx >= 0 && nx < w) v = origen[y * w + nx];
      }
      paso[y * w + x] = v;
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let d = -radio; d <= radio && !v; d++) {
        const ny = y + d;
        if (ny >= 0 && ny < h) v = paso[ny * w + x];
      }
      if (v) opaco[(y + y0) * width + (x + x0)] = 1;
    }
  }
}

/** Cuenta grupos consecutivos de contorno entre (x,y) y el borde izquierdo. */
function contarCruces(esContorno, width, x, y) {
  const fila = y * width;
  let cruces = 0;
  let anterior = 0;
  for (let i = 0; i < x; i++) {
    const actual = esContorno[fila + i];
    if (actual && !anterior) cruces++;
    anterior = actual;
  }
  return cruces;
}

function calcularRecorte(opaco, width, height) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const fila = y * width;
    for (let x = 0; x < width; x++) {
      if (!opaco[fila + x]) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (maxX < 0) throw new Error('No se detectó ninguna forma en el logotipo.');

  const margen = Math.round(Math.max(maxX - minX, maxY - minY) * MARGEN);
  const x = Math.max(0, minX - margen);
  const y = Math.max(0, minY - margen);
  return {
    x,
    y,
    w: Math.min(width, maxX + margen + 1) - x,
    h: Math.min(height, maxY + margen + 1) - y,
  };
}

/** Genera el buffer RGBA recortado, con el color pedido y alfa binaria. */
function componer(opaco, width, caja, color) {
  const rgba = Buffer.alloc(caja.w * caja.h * 4);
  for (let y = 0; y < caja.h; y++) {
    const origen = (y + caja.y) * width + caja.x;
    const destino = y * caja.w * 4;
    for (let x = 0; x < caja.w; x++) {
      const o = destino + x * 4;
      rgba[o] = color.r;
      rgba[o + 1] = color.g;
      rgba[o + 2] = color.b;
      rgba[o + 3] = opaco[origen + x] ? 255 : 0;
    }
  }
  return rgba;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
