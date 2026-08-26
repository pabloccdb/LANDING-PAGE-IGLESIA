/**
 * Descarga las fotos públicas del Facebook de la iglesia, en alta resolución.
 *
 * Por qué así y no con `curl`: Facebook no le entrega nada a un cliente que no
 * ejecute JavaScript, y la parrilla solo muestra miniaturas de 206px. La
 * versión grande (hasta 2048px) aparece únicamente al abrir cada foto.
 *
 * La página tiene varios álbumes. Se recorre cada uno abriendo su primera foto
 * y avanzando con el control "siguiente" del visor, que es como lo haría
 * cualquier visitante. Solo se toca contenido público de la propia iglesia.
 *
 * Las imágenes quedan en `fotos/originales/`, con su fecha en
 * `fotos/indice.json` para que puedas elegir cuáles se usan.
 *
 * Uso:  node scripts/bajar-fotos.mjs [--max 200] [--por-album 60]
 */

import puppeteer from 'puppeteer-core';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO = path.join(RAIZ, 'fotos', 'originales');
const INDICE = path.join(RAIZ, 'fotos', 'indice.json');
const PAGINA = 'https://www.facebook.com/IBBA.Nogales';

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);

const arg = (nombre, porDefecto) =>
  Number(process.argv[process.argv.indexOf(nombre) + 1]) || porDefecto;

const MAX = arg('--max', 200);
const POR_ALBUM = arg('--por-album', 60);
/** Por debajo de esto es una miniatura o un avatar, no una foto de verdad. */
const ANCHO_MINIMO = 700;

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  if (!CHROME) throw new Error('No se encontró Chrome ni Edge.');
  await mkdir(DESTINO, { recursive: true });

  const navegador = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--disable-gpu', '--lang=es-MX', '--window-size=1600,1200'],
  });

  const pagina = await navegador.newPage();
  await pagina.setViewport({ width: 1600, height: 1200 });

  // El script es aditivo: nunca borra ni reescribe lo ya descargado. Las
  // fotos previas se conservan y solo se añaden las nuevas.
  const previo = await leerIndice();
  console.log(`Ya descargadas: ${previo.length}`);

  const albumes = await buscarAlbumes(pagina);
  console.log(`Álbumes encontrados: ${albumes.length}\n`);

  // Las claves ya conocidas evitan volver a bajar la misma foto.
  const vistas = new Set(previo.map((p) => p.clave).filter(Boolean));
  const encontradas = [];

  // Primero se reúnen los identificadores de foto de todos los álbumes, y
  // después se visita cada uno. Antes se abría solo la primera foto de cada
  // álbum, que resultaba ser siempre la misma portada de la página.
  const fotos = new Set();
  for (const album of albumes) {
    const ids = await fotosDeAlbum(pagina, album);
    ids.forEach((id) => fotos.add(id));
    console.log(`  álbum ${album}: ${ids.length} fotos`);
  }
  console.log(`\nFotos únicas listadas: ${fotos.size}\n`);

  // La numeración continúa después de la última existente, para no pisar
  // ningún archivo anterior.
  const estado = {
    indice: [...previo],
    n: previo.reduce((maximo, p) => {
      const m = /(\d+)\.jpg$/.exec(p.archivo ?? '');
      return m ? Math.max(maximo, Number(m[1])) : maximo;
    }, 0),
  };

  for (const id of fotos) {
    if (encontradas.length >= MAX) break;
    try {
      await leerFoto(pagina, id, vistas, encontradas, estado);
    } catch (e) {
      // Puppeteer suelta "detached Frame" cuando Facebook reemplaza el visor
      // a media navegación. Antes eso tiraba todo el proceso y se perdía la
      // sesión entera; ahora se salta esa foto y sigue.
      process.stdout.write('!');
    }
  }

  await guardarIndice(estado.indice);
  console.log(`\n\nTotal en el índice: ${estado.indice.length}`);
  console.log('Fechas y textos en fotos/indice.json');
  await navegador.close();
}

/** Descarga una foto y actualiza el índice en disco de inmediato. */
async function guardar(foto, estado) {
  const nombre = `ibba-${String(++estado.n).padStart(3, '0')}.jpg`;
  const destino = path.join(DESTINO, nombre);

  if (existsSync(destino)) {
    process.stdout.write('s');
    return;
  }

  try {
    const respuesta = await fetch(foto.imagen, {
      headers: { 'User-Agent': 'Mozilla/5.0', Referer: PAGINA },
    });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    await writeFile(destino, Buffer.from(await respuesta.arrayBuffer()));

    estado.indice.push({
      archivo: nombre,
      clave: foto.clave,
      fecha: foto.fecha,
      ancho: foto.ancho,
      alto: foto.alto,
      texto: foto.texto,
      url: foto.url,
    });
    await guardarIndice(estado.indice);
    process.stdout.write('.');
  } catch {
    estado.n--; // el número no se consume si la descarga falló
    process.stdout.write('x');
  }
}

async function guardarIndice(indice) {
  await writeFile(INDICE, JSON.stringify(indice, null, 2) + '\n', 'utf8');
}

/** Lee el índice previo; si no existe todavía, arranca vacío. */
async function leerIndice() {
  try {
    return JSON.parse(await readFile(INDICE, 'utf8'));
  } catch {
    return [];
  }
}

/** Los identificadores de álbum aparecen en los enlaces `set=a.<id>`. */
async function buscarAlbumes(pagina) {
  const ids = new Set();

  for (const ruta of ['/photos_albums', '/photos', '/posts']) {
    try {
      await pagina.goto(PAGINA + ruta, {
        waitUntil: 'networkidle2',
        timeout: 60000,
      });
      await espera(3500);

      for (let i = 0; i < 6; i++) {
        const hrefs = await pagina.evaluate(() =>
          [...document.querySelectorAll('a')].map((a) => a.href)
        );
        hrefs.forEach((h) => {
          const m = h.match(/set=a\.(\d+)/);
          if (m) ids.add(m[1]);
        });
        await pagina.evaluate(() => window.scrollBy(0, window.innerHeight * 2));
        await espera(2000);
      }
    } catch {
      /* una pestaña que falle no debe frenar a las otras */
    }
  }

  return [...ids];
}

/** Lista los identificadores de foto de un álbum, haciendo scroll. */
async function fotosDeAlbum(pagina, album) {
  const ids = new Set();

  try {
    await pagina.goto(`https://www.facebook.com/media/set/?set=a.${album}`, {
      waitUntil: 'networkidle2',
      timeout: 60000,
    });
    await espera(3500);

    for (let i = 0; i < 8; i++) {
      const nuevos = await pagina.evaluate(() =>
        [...document.querySelectorAll('a[href*="fbid="]')]
          .map((a) => a.href.match(/fbid=(\d+)/)?.[1])
          .filter(Boolean)
      );
      nuevos.forEach((id) => ids.add(id));
      await pagina.evaluate(() => window.scrollBy(0, window.innerHeight * 2));
      await espera(1800);
    }
  } catch {
    /* un álbum que falle no debe frenar a los demás */
  }

  return [...ids].slice(0, POR_ALBUM);
}

/**
 * Abre una foto y recoge su versión grande. Desde ahí también avanza con el
 * control "Foto siguiente" del visor, que a veces destapa fotos que la
 * parrilla no llegó a listar.
 */
async function leerFoto(pagina, id, vistas, encontradas, estado) {
  try {
    await pagina.goto(`https://www.facebook.com/photo/?fbid=${id}`, {
      waitUntil: 'networkidle2',
      timeout: 60000,
    });
  } catch {
    process.stdout.write('!');
    return;
  }
  await espera(2500);

  let repetidasSeguidas = 0;

  for (let paso = 0; paso < 8 && encontradas.length < MAX; paso++) {
    const datos = await pagina.evaluate((minimo) => {
      const candidatas = [...document.querySelectorAll('img')]
        .map((i) => ({
          src: i.currentSrc || i.src,
          w: i.naturalWidth,
          h: i.naturalHeight,
        }))
        .filter((c) => /fbcdn/.test(c.src) && c.w >= minimo)
        .sort((a, b) => b.w * b.h - a.w * a.h);

      const bruto = (document.body.innerText || '')
        .replace(/Iniciar sesion|Iniciar sesión/g, '')
        .replace(/\s+/g, ' ')
        .trim();

      const meses =
        'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre';
      const patron = new RegExp(
        '\\d{1,2} de (?:' + meses + ')(?: de \\d{4})?',
        'i'
      );

      // El visor pone la fecha como aria-label de un enlace ("25 de julio").
      const etiquetaFecha = [...document.querySelectorAll('[aria-label]')]
        .map((e) => e.getAttribute('aria-label'))
        .find((t) => t && patron.test(t));

      const fecha =
        etiquetaFecha ?? (bruto.match(patron) ? bruto.match(patron)[0] : null);

      return {
        mejor: candidatas[0] ?? null,
        fecha,
        texto: bruto.slice(0, 220),
        url: location.href,
      };
    }, ANCHO_MINIMO);

    if (datos.mejor) {
      // El nombre del archivo en el CDN evita guardar la misma foto dos veces
      // cuando dos álbumes se solapan.
      const clave = datos.mejor.src.split('/').pop()?.split('?')[0] ?? '';
      if (clave && !vistas.has(clave)) {
        vistas.add(clave);
        const foto = {
          clave,
          imagen: datos.mejor.src,
          ancho: datos.mejor.w,
          alto: datos.mejor.h,
          fecha: datos.fecha,
          texto: datos.texto,
          url: datos.url,
        };
        encontradas.push(foto);
        repetidasSeguidas = 0;

        // Se guarda en el acto. Antes se descargaba todo al final y un fallo
        // del navegador a mitad de camino se llevaba la sesión completa.
        await guardar(foto, estado);
      } else {
        repetidasSeguidas++;
        process.stdout.write('=');
      }
    } else {
      repetidasSeguidas++;
      process.stdout.write('-');
    }

    // Cuando el visor da la vuelta al álbum empieza a repetir: es la señal de
    // que ya no queda nada nuevo por este camino.
    if (repetidasSeguidas >= 3) break;

    if (!(await siguiente(pagina))) break;
    await espera(1800);
  }
}

/** Pulsa el control de avance del visor. En español es "Foto siguiente". */
async function siguiente(pagina) {
  return pagina.evaluate(() => {
    for (const etiqueta of [
      'Foto siguiente',
      'Next photo',
      'Siguiente foto',
      'Siguiente',
    ]) {
      const boton = document.querySelector(`[aria-label="${etiqueta}"]`);
      if (boton) {
        boton.click();
        return true;
      }
    }
    return false;
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
