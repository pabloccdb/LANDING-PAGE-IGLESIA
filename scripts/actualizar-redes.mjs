/**
 * Fase 7 — Actualiza src/data/redes.json con la última publicación de cada red.
 *
 * Se ejecuta en el servidor (build o cron), nunca en el navegador: los tokens
 * jamás deben llegar al cliente.
 *
 * Variables de entorno necesarias (ninguna es obligatoria: la red que no
 * tenga credenciales simplemente conserva lo que ya había en el JSON, y la
 * tarjeta cae a su estado "visítanos"):
 *
 *   META_TOKEN            Token de larga duración de la app de Meta
 *   IG_USER_ID            ID de la cuenta de Instagram Business
 *   FB_PAGE_ID            ID de la Página de Facebook
 *   TIKTOK_TOKEN          Token de la Display API de TikTok (requiere aprobación)
 *
 * Uso:  node scripts/actualizar-redes.mjs
 */

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO = path.join(RAIZ, 'src', 'data', 'redes.json');

const VERSION_GRAPH = 'v21.0';

const PERFILES = {
  instagram: 'https://www.instagram.com/ibba.nogales/',
  facebook: 'https://www.facebook.com/IBBA.Nogales',
  tiktok: 'https://www.tiktok.com/@ibbanogales',
};

async function main() {
  const previo = JSON.parse(await readFile(DESTINO, 'utf8'));

  // Las tres se piden en paralelo; una que falle no debe frenar a las otras.
  const resultados = await Promise.allSettled([
    traerInstagram(),
    traerFacebook(),
    traerTikTok(),
  ]);

  const redes = ['instagram', 'facebook', 'tiktok'];
  const publicaciones = [];
  let algunaViva = false;

  resultados.forEach((resultado, i) => {
    const red = redes[i];
    const anterior = previo.publicaciones.find((p) => p.red === red);

    if (resultado.status === 'fulfilled' && resultado.value) {
      publicaciones.push(resultado.value);
      algunaViva = true;
      console.log(`${red}: actualizado (${resultado.value.fecha})`);
      return;
    }

    // Se conserva lo último bueno. Una caída temporal de la API no debe
    // vaciar la sección en la web.
    const motivo =
      resultado.status === 'rejected' ? resultado.reason.message : 'sin datos';
    console.warn(`${red}: se conserva lo anterior (${motivo})`);
    publicaciones.push(
      anterior ?? {
        red,
        url: PERFILES[red],
        miniatura: null,
        texto: null,
        fecha: null,
        tipo: 'imagen',
      }
    );
  });

  const salida = {
    actualizado: new Date().toISOString(),
    origen: algunaViva ? 'api' : previo.origen,
    publicaciones,
  };

  await writeFile(DESTINO, JSON.stringify(salida, null, 2) + '\n', 'utf8');
  console.log(`\nEscrito ${path.relative(RAIZ, DESTINO)}`);

  // Si ninguna red respondió, se sale con error para que el cron lo reporte
  // en lugar de fallar en silencio durante semanas.
  if (!algunaViva) {
    console.error('Ninguna red respondió. Revisa los tokens.');
    process.exit(1);
  }
}

async function pedirJson(url) {
  const respuesta = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!respuesta.ok) {
    throw new Error(`HTTP ${respuesta.status} en ${new URL(url).hostname}`);
  }
  const datos = await respuesta.json();
  if (datos.error) throw new Error(datos.error.message ?? 'error de la API');
  return datos;
}

async function traerInstagram() {
  const { META_TOKEN, IG_USER_ID } = process.env;
  if (!META_TOKEN || !IG_USER_ID) return null;

  const url = new URL(
    `https://graph.facebook.com/${VERSION_GRAPH}/${IG_USER_ID}/media`
  );
  url.searchParams.set(
    'fields',
    'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp'
  );
  url.searchParams.set('limit', '1');
  url.searchParams.set('access_token', META_TOKEN);

  const datos = await pedirJson(url.toString());
  const post = datos.data?.[0];
  if (!post) return null;

  return {
    red: 'instagram',
    url: post.permalink,
    // En los videos, media_url es el archivo de video: hay que usar la miniatura.
    miniatura: post.thumbnail_url ?? post.media_url ?? null,
    texto: recortar(post.caption),
    fecha: post.timestamp,
    tipo: tipoDesdeMeta(post.media_type),
  };
}

async function traerFacebook() {
  const { META_TOKEN, FB_PAGE_ID } = process.env;
  if (!META_TOKEN || !FB_PAGE_ID) return null;

  const url = new URL(
    `https://graph.facebook.com/${VERSION_GRAPH}/${FB_PAGE_ID}/posts`
  );
  url.searchParams.set('fields', 'id,message,full_picture,permalink_url,created_time');
  url.searchParams.set('limit', '1');
  url.searchParams.set('access_token', META_TOKEN);

  const datos = await pedirJson(url.toString());
  const post = datos.data?.[0];
  if (!post) return null;

  return {
    red: 'facebook',
    url: post.permalink_url ?? PERFILES.facebook,
    miniatura: post.full_picture ?? null,
    texto: recortar(post.message),
    fecha: post.created_time,
    tipo: 'imagen',
  };
}

async function traerTikTok() {
  const { TIKTOK_TOKEN } = process.env;
  if (!TIKTOK_TOKEN) return null;

  // La Display API exige POST con la lista de campos en la query.
  const url = new URL('https://open.tiktokapis.com/v2/video/list/');
  url.searchParams.set(
    'fields',
    'id,title,cover_image_url,share_url,create_time'
  );

  const respuesta = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TIKTOK_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ max_count: 1 }),
  });

  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} en TikTok`);

  const datos = await respuesta.json();
  if (datos.error && datos.error.code !== 'ok') {
    throw new Error(datos.error.message ?? 'error de la API');
  }

  const video = datos.data?.videos?.[0];
  if (!video) return null;

  return {
    red: 'tiktok',
    url: video.share_url ?? PERFILES.tiktok,
    miniatura: video.cover_image_url ?? null,
    texto: recortar(video.title),
    // create_time viene en segundos Unix.
    fecha: new Date(video.create_time * 1000).toISOString(),
    tipo: 'video',
  };
}

function tipoDesdeMeta(tipo) {
  if (tipo === 'VIDEO') return 'video';
  if (tipo === 'CAROUSEL_ALBUM') return 'carrusel';
  return 'imagen';
}

/** Los pies de foto pueden ser larguísimos; la tarjeta muestra 4 líneas. */
function recortar(texto, maximo = 220) {
  if (!texto) return null;
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (limpio.length <= maximo) return limpio;
  return limpio.slice(0, maximo).replace(/\s\S*$/, '') + '…';
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
