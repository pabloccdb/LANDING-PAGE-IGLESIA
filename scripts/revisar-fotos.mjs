/**
 * Revisa los encuadres de las fotografías tal como quedan en la página.
 *
 * Mirar el archivo original no sirve: lo que decide si una cabeza queda
 * cortada es el recorte que hace el navegador con `object-fit: cover` y
 * `object-position`, y eso depende del ancho de pantalla. Así que se abre la
 * página de verdad, se recorta cada imagen tal como se ve, y se arma una hoja
 * de contacto para revisarla de un vistazo.
 *
 * Además calcula cuánto se está recortando por arriba y por abajo, y avisa
 * cuando el recorte superior es grande: es donde suelen quedar las cabezas.
 *
 * Uso:  node scripts/revisar-fotos.mjs [url]
 * Requiere el servidor levantado (npm run preview).
 */

import puppeteer from 'puppeteer-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = path.join(RAIZ, 'capturas', 'fotos');
const URL_BASE = process.argv[2] ?? 'http://localhost:4321/';

const NAVEGADORES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];

const PANTALLAS = [
  { nombre: 'movil', width: 390, height: 844, deviceScaleFactor: 2 },
  { nombre: 'escritorio', width: 1440, height: 900, deviceScaleFactor: 1 },
];

/** Recorte superior a partir del cual conviene mirar con lupa. */
const AVISO_RECORTE = 0.18;

async function main() {
  await mkdir(SALIDA, { recursive: true });

  const ejecutable = NAVEGADORES.find((p) => existsSync(p));
  if (!ejecutable) throw new Error('No se encontró Chrome ni Edge.');

  const navegador = await puppeteer.launch({
    executablePath: ejecutable,
    headless: true,
    args: ['--disable-gpu', '--hide-scrollbars'],
  });

  let avisos = 0;

  for (const pantalla of PANTALLAS) {
    const pagina = await navegador.newPage();
    await pagina.setViewport(pantalla);
    await pagina.goto(URL_BASE, { waitUntil: 'networkidle2', timeout: 60000 });

    // Recorre la página entera para que se disparen las cargas diferidas y
    // el revelado por scroll; si no, las fotos de abajo salen en blanco.
    await pagina.evaluate(async () => {
      const paso = window.innerHeight * 0.8;
      for (let y = 0; y < document.body.scrollHeight; y += paso) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 260));
      }
      window.scrollTo(0, 0);
    });
    await new Promise((r) => setTimeout(r, 1200));

    const imagenes = await pagina.evaluate(() => {
      return [...document.querySelectorAll('img')]
        .filter((img) => img.currentSrc.includes('/fotos/'))
        .map((img) => {
          const caja = img.getBoundingClientRect();
          const estilo = getComputedStyle(img);
          const natural = img.naturalWidth / img.naturalHeight;
          const mostrada = caja.width / caja.height;

          // Con `cover`, la imagen se escala hasta tapar la caja; lo que
          // sobra se recorta. Aquí se calcula cuánto sobra en cada eje.
          const sobraVertical =
            natural > mostrada ? 1 - mostrada / natural : 0;
          const sobraHorizontal =
            natural < mostrada ? 1 - natural / mostrada : 0;

          // `object-position` reparte ese sobrante entre los dos lados.
          const posicion = estilo.objectPosition.split(' ');
          const porcentaje = (v) => {
            if (v === 'top' || v === 'left') return 0;
            if (v === 'bottom' || v === 'right') return 1;
            if (v === 'center') return 0.5;
            return parseFloat(v) / 100;
          };

          return {
            archivo: img.currentSrc.split('/').pop(),
            ancho: Math.round(caja.width),
            alto: Math.round(caja.height),
            objectPosition: estilo.objectPosition,
            recorteArriba: sobraVertical * porcentaje(posicion[1] ?? '50%'),
            recorteAbajo:
              sobraVertical * (1 - porcentaje(posicion[1] ?? '50%')),
            recorteLados: sobraHorizontal,
            alto_pagina: Math.round(caja.top + window.scrollY),
          };
        });
    });

    console.log(`\n=== ${pantalla.nombre} (${pantalla.width}px) ===`);

    const recortes = [];

    for (const [i, info] of imagenes.entries()) {
      const nombre = `${pantalla.nombre}-${String(i + 1).padStart(2, '0')}.png`;
      const destino = path.join(SALIDA, nombre);

      // Se lleva la imagen a pantalla antes de capturarla.
      await pagina.evaluate((y) => window.scrollTo(0, y - 100), info.alto_pagina);
      await new Promise((r) => setTimeout(r, 450));

      try {
        const manejadores = await pagina.$$('img');
        const objetivo = [];
        for (const m of manejadores) {
          const src = await m.evaluate((e) => e.currentSrc);
          if (src.split('/').pop() === info.archivo) objetivo.push(m);
        }
        if (objetivo.length) {
          await objetivo[0].screenshot({ path: destino });
          recortes.push(destino);
        }
      } catch {
        /* una imagen fuera de pantalla no debe frenar la revisión */
      }

      const alerta = info.recorteArriba > AVISO_RECORTE ? '  <-- REVISAR' : '';
      if (alerta) avisos++;

      console.log(
        `  ${info.archivo}  ${info.ancho}x${info.alto}  ` +
          `pos:${info.objectPosition}  ` +
          `recorte arriba ${(info.recorteArriba * 100).toFixed(0)}% / ` +
          `abajo ${(info.recorteAbajo * 100).toFixed(0)}%${alerta}`
      );
    }

    await hojaDeContacto(recortes, path.join(SALIDA, `hoja-${pantalla.nombre}.jpg`));
    await pagina.close();
  }

  await navegador.close();

  console.log(
    `\nHojas de contacto en capturas/fotos/.` +
      (avisos
        ? `\n${avisos} imagen(es) con recorte superior alto: míralas antes de dar por bueno el encuadre.`
        : '\nNingún recorte superior sospechoso.')
  );
}

/** Junta las capturas en una sola imagen para poder revisarlas de golpe. */
async function hojaDeContacto(rutas, destino) {
  if (!rutas.length) return;

  const ancho = 460;
  const alto = 300;
  const columnas = 3;
  const filas = Math.ceil(rutas.length / columnas);

  const piezas = [];
  for (const [i, ruta] of rutas.entries()) {
    const buffer = await sharp(ruta)
      .resize(ancho, alto, { fit: 'contain', background: '#111' })
      .toBuffer();
    piezas.push({
      input: buffer,
      left: (i % columnas) * ancho,
      top: Math.floor(i / columnas) * alto,
    });
  }

  await sharp({
    create: {
      width: columnas * ancho,
      height: filas * alto,
      channels: 3,
      background: '#111',
    },
  })
    .composite(piezas)
    .jpeg({ quality: 84 })
    .toFile(destino);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
