/**
 * Revisión automática de la página contra las reglas críticas del plan.
 *
 * Comprueba en un navegador real, en varios anchos:
 *   - que no haya scroll horizontal,
 *   - que todo destino táctil mida al menos 44x44,
 *   - que el texto cumpla contraste AA (4.5:1),
 *   - que las imágenes tengan alt y dimensiones declaradas,
 *   - que la jerarquía de encabezados no salte niveles.
 *
 * Uso:  node scripts/revisar.mjs [url]
 * Requiere el servidor levantado (npm run preview).
 */

import puppeteer from 'puppeteer-core';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAPTURAS = path.join(RAIZ, 'capturas');
const URL_BASE = process.argv[2] ?? 'http://localhost:4321/';

const NAVEGADORES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];

const ANCHOS = [
  { nombre: 'movil', width: 390, height: 844, deviceScaleFactor: 2 },
  { nombre: 'tablet', width: 768, height: 1024, deviceScaleFactor: 1 },
  { nombre: 'escritorio', width: 1440, height: 900, deviceScaleFactor: 1 },
];

async function main() {
  await mkdir(CAPTURAS, { recursive: true });

  const { existsSync } = await import('node:fs');
  const ejecutable = NAVEGADORES.find((p) => existsSync(p));
  if (!ejecutable) throw new Error('No se encontró Chrome ni Edge.');

  const navegador = await puppeteer.launch({
    executablePath: ejecutable,
    headless: true,
    args: ['--disable-gpu', '--hide-scrollbars'],
  });

  let fallos = 0;

  for (const perfil of ANCHOS) {
    const pagina = await navegador.newPage();
    await pagina.setViewport(perfil);
    await pagina.goto(URL_BASE, { waitUntil: 'networkidle2', timeout: 60000 });
    // Da tiempo al revelado por scroll y a que asienten las fuentes.
    await pagina.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await new Promise((r) => setTimeout(r, 1200));
    await pagina.evaluate(() => window.scrollTo(0, 0));
    await new Promise((r) => setTimeout(r, 400));

    const informe = await pagina.evaluate(auditar);

    console.log(`\n=== ${perfil.nombre} (${perfil.width}px) ===`);
    console.log(
      `ancho de contenido ${informe.scrollWidth} / ventana ${informe.viewport}` +
        (informe.scrollWidth > informe.viewport
          ? informe.desbordaHorizontal
            ? '  (SE DESPLAZA)'
            : '  (recortado, no se desplaza)'
          : '')
    );

    const problemas = [
      ...(informe.desbordaHorizontal
        ? [
            `La página se puede arrastrar de lado (${informe.scrollWidth} > ${informe.viewport})`,
          ]
        : []),
      ...informe.tactilesPequenos.map(
        (t) => `Destino táctil ${t.tamano} (<44px): ${t.texto}`
      ),
      ...informe.contrasteBajo.map(
        (c) => `Contraste ${c.ratio}:1 (<4.5): "${c.texto}"`
      ),
      ...informe.imagenesSinAlt.map((i) => `Imagen sin alt: ${i}`),
      ...informe.imagenesSinMedidas.map((i) => `Imagen sin width/height: ${i}`),
      ...informe.saltosEncabezado.map((s) => `Salto de encabezado: ${s}`),
    ];

    if (informe.decorativos.length > 0) {
      console.log(
        `  · decorativo (aria-hidden), no se mide como texto: ${informe.decorativos
          .map((t) => `"${t}"`)
          .join(', ')}`
      );
    }

    if (informe.contrasteManual.length > 0) {
      console.log(
        `  · texto en degradado, contraste a revisar a ojo: ${informe.contrasteManual
          .map((t) => `"${t}"`)
          .join(', ')}`
      );
    }

    if (problemas.length === 0) {
      console.log('OK — sin hallazgos.');
    } else {
      fallos += problemas.length;
      problemas.forEach((p) => console.log(`  ✗ ${p}`));
    }

    await pagina.screenshot({
      path: path.join(CAPTURAS, `${perfil.nombre}.png`),
      fullPage: true,
    });

    await pagina.close();
  }

  await navegador.close();

  console.log(
    fallos === 0
      ? '\nTodas las revisiones pasaron.'
      : `\n${fallos} hallazgo(s). Capturas en capturas/.`
  );
  process.exit(fallos === 0 ? 0 : 1);
}

/** Se ejecuta dentro del navegador. */
function auditar() {
  const viewport = document.documentElement.clientWidth;
  const scrollWidth = document.documentElement.scrollWidth;

  // Comparar anchos no basta: un elemento con `transform` ensancha su caja
  // de pintado sin que la página pueda desplazarse, y con `overflow-x: clip`
  // en la raíz eso queda recortado. Lo que molesta al usuario es poder
  // arrastrar la página de lado, así que se comprueba eso directamente.
  const antes = document.documentElement.scrollLeft;
  document.documentElement.scrollLeft = 40;
  const sePuedeDesplazar = document.documentElement.scrollLeft > 0;
  document.documentElement.scrollLeft = antes;

  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return (
      r.width > 0 &&
      r.height > 0 &&
      s.visibility !== 'hidden' &&
      s.display !== 'none' &&
      s.opacity !== '0'
    );
  };

  // --- Destinos táctiles ---
  const tactilesPequenos = [];
  document
    .querySelectorAll('a[href], button, [role="button"], input, select')
    .forEach((el) => {
      if (!visible(el)) return;
      // El enlace "saltar al contenido" vive oculto y solo crece al recibir
      // foco; medirlo en reposo daría un falso positivo.
      if (el.closest('.sr-only')) return;
      const r = el.getBoundingClientRect();
      if (r.width >= 44 && r.height >= 44) return;
      tactilesPequenos.push({
        tamano: `${Math.round(r.width)}x${Math.round(r.height)}`,
        texto: (el.textContent || el.getAttribute('aria-label') || '?')
          .trim()
          .slice(0, 45),
      });
    });

  // --- Contraste ---
  const canalLineal = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const luminancia = ([r, g, b]) =>
    0.2126 * canalLineal(r) + 0.7152 * canalLineal(g) + 0.0722 * canalLineal(b);
  // Tailwind v4 emite los colores en oklch y Chrome los conserva así en el
  // estilo calculado. Leerlos con una expresión regular daría números sin
  // sentido, por eso se resuelven pintándolos en un canvas: devuelve el RGBA
  // real sea cual sea el espacio de color de origen.
  const lienzo = document.createElement('canvas');
  lienzo.width = 1;
  lienzo.height = 1;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  const cache = new Map();

  const aRgba = (css) => {
    if (cache.has(css)) return cache.get(css);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    const valor = [d[0], d[1], d[2], d[3] / 255];
    cache.set(css, valor);
    return valor;
  };

  /**
   * Fondo real detrás de un elemento. Va componiendo capa sobre capa hacia
   * arriba en el árbol: una barra con `bg-navy-900/95` es prácticamente
   * navy, y quedarse en el primer ancestro totalmente opaco la ignoraría.
   */
  const fondoEfectivo = (el) => {
    const capas = [];
    let nodo = el;
    while (nodo && nodo !== document.documentElement) {
      const capa = aRgba(getComputedStyle(nodo).backgroundColor);
      if (capa[3] > 0.001) {
        capas.push(capa);
        if (capa[3] >= 0.999) break;
      }
      nodo = nodo.parentElement;
    }

    // De la capa más lejana a la más cercana.
    let resultado = [255, 255, 255];
    for (let i = capas.length - 1; i >= 0; i--) {
      const [r, g, b, a] = capas[i];
      resultado = [r, g, b].map((c, j) => c * a + resultado[j] * (1 - a));
    }
    return resultado;
  };

  const contrasteBajo = [];
  const contrasteManual = [];
  const decorativos = [];
  const SELECTOR_TEXTO = 'p, h1, h2, h3, h4, li, a, span, strong, address';
  document.querySelectorAll(SELECTOR_TEXTO).forEach((el) => {
    if (!visible(el)) return;

    // Lo marcado `aria-hidden` no es texto para leer: es materia decorativa
    // —un grabado en seco, una marca de agua— y su información tiene que
    // estar en otro sitio de forma accesible. Medirlo como texto daba falsos
    // positivos. Se reporta aparte para no ignorarlo en silencio: si algo
    // aparece aquí que sí debía leerse, es que está mal marcado.
    if (el.closest('[aria-hidden="true"]')) {
      const propioD = Array.from(el.childNodes)
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent.trim())
        .join('');
      if (propioD.length >= 2) decorativos.push(propioD.slice(0, 45));
      return;
    }

    // El texto con degradado recortado tiene `color: transparent`; medirlo
    // daría siempre 1:1. No se puede calcular automáticamente porque el
    // contraste varía a lo largo del degradado, así que se aparta para
    // revisión manual en lugar de ignorarlo en silencio.
    const s0 = getComputedStyle(el);
    if (
      s0.backgroundClip === 'text' ||
      s0.webkitBackgroundClip === 'text'
    ) {
      const propio0 = Array.from(el.childNodes)
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent.trim())
        .join('');
      if (propio0.length >= 2) contrasteManual.push(propio0.slice(0, 45));
      return;
    }
    // Solo nodos con texto propio, para no medir contenedores.
    const propio = Array.from(el.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent.trim())
      .join('');
    if (propio.length < 2) return;

    const s = getComputedStyle(el);
    const [fr, fg_, fb, a] = aRgba(s.color);
    const bg = fondoEfectivo(el);

    // Texto con transparencia: se compone sobre el fondo antes de medir.
    const mezclado = [fr, fg_, fb].map((c, i) => c * a + bg[i] * (1 - a));

    const l1 = luminancia(mezclado);
    const l2 = luminancia(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);

    // Texto grande (>=24px, o >=18.66px en negrita) pasa con 3:1.
    const tamano = parseFloat(s.fontSize);
    const negrita = Number(s.fontWeight) >= 700;
    const minimo = tamano >= 24 || (tamano >= 18.66 && negrita) ? 3 : 4.5;

    if (ratio < minimo) {
      contrasteBajo.push({
        ratio: ratio.toFixed(2),
        texto: propio.slice(0, 45),
      });
    }
  });

  // --- Imágenes ---
  const imagenesSinAlt = [];
  const imagenesSinMedidas = [];
  document.querySelectorAll('img').forEach((img) => {
    const nombre = img.getAttribute('src') ?? '(sin src)';
    if (img.getAttribute('alt') === null) imagenesSinAlt.push(nombre);
    if (!img.getAttribute('width') || !img.getAttribute('height')) {
      imagenesSinMedidas.push(nombre);
    }
  });

  // --- Jerarquía de encabezados ---
  const saltosEncabezado = [];
  let previo = 0;
  document.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
    const nivel = Number(h.tagName[1]);
    if (previo && nivel > previo + 1) {
      saltosEncabezado.push(`h${previo} → h${nivel} en "${h.textContent.trim().slice(0, 35)}"`);
    }
    previo = nivel;
  });

  return {
    viewport,
    scrollWidth,
    desbordaHorizontal: sePuedeDesplazar,
    tactilesPequenos,
    contrasteBajo,
    contrasteManual,
    decorativos,
    imagenesSinAlt,
    imagenesSinMedidas,
    saltosEncabezado,
  };
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
