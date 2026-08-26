/**
 * Convierte las fotos descargadas en assets web.
 *
 * Genera AVIF y WebP en cuatro anchos para que el navegador baje solo lo que
 * necesita: una foto de 2048px en un móvil de 390px son ~1.5 MB tirados.
 * También extrae el color dominante de cada una, que se usa como fondo
 * mientras la imagen carga y evita el salto de maquetación.
 *
 * Uso:  node scripts/procesar-fotos.mjs
 */

import sharp from 'sharp';
import { mkdir, writeFile, readdir, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGEN = path.join(RAIZ, 'fotos', 'originales');
const DESTINO = path.join(RAIZ, 'public', 'fotos');
const MANIFIESTO = path.join(RAIZ, 'src', 'data', 'fotos.json');
const SELECCION = path.join(RAIZ, 'src', 'data', 'momentos.ts');

const ANCHOS = [640, 1024, 1600, 2048];

async function main() {
  await mkdir(DESTINO, { recursive: true });

  // Solo se publican las fotos que la página realmente usa. Procesar las 47
  // descargadas dejaba 39 MB en `public/`, de los que sobraban tres cuartas
  // partes. Al cambiar una foto en momentos.ts hay que volver a correr esto.
  const usadas = new Set(
    (await readFile(SELECCION, 'utf8')).match(/ibba-\d+/g) ?? []
  );

  if (usadas.size === 0) {
    throw new Error('No se encontró ninguna foto referenciada en momentos.ts.');
  }

  const archivos = (await readdir(ORIGEN))
    .filter((f) => /\.(jpe?g|png)$/i.test(f))
    .filter((f) => usadas.has(path.parse(f).name))
    .sort();

  // Se limpia lo publicado antes de regenerar, para que al quitar una foto de
  // la selección no queden sus archivos huérfanos ocupando espacio.
  await rm(DESTINO, { recursive: true, force: true });
  await mkdir(DESTINO, { recursive: true });

  const manifiesto = [];

  for (const archivo of archivos) {
    const base = path.parse(archivo).name;
    const entrada = path.join(ORIGEN, archivo);
    const imagen = sharp(entrada);
    const meta = await imagen.metadata();

    for (const ancho of ANCHOS) {
      if (ancho > meta.width) continue;

      // Reducir una foto siempre la ablanda; un enfoque leve devuelve el
      // detalle sin dejar halos. Solo se aplica cuando de verdad se reduce.
      const redimensionada = imagen
        .clone()
        .resize({ width: ancho, withoutEnlargement: true });

      if (ancho < meta.width) {
        redimensionada.sharpen({ sigma: 0.6, m1: 0.4, m2: 0.9 });
      }

      // Los originales de Facebook topan en 2048px, así que en pantallas de
      // alta densidad no sobra resolución: se compensa con calidad alta.
      await redimensionada
        .clone()
        .avif({ quality: 68, effort: 5, chromaSubsampling: '4:4:4' })
        .toFile(path.join(DESTINO, `${base}-${ancho}.avif`));

      await redimensionada
        .clone()
        .webp({ quality: 86, effort: 5, smartSubsample: true })
        .toFile(path.join(DESTINO, `${base}-${ancho}.webp`));
    }

    // Color dominante: se calcula reduciendo la imagen a 1px.
    const { data } = await imagen
      .clone()
      .resize(1, 1, { fit: 'cover' })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const color = `#${[data[0], data[1], data[2]]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')}`;

    // Miniatura borrosa incrustada en el HTML. Un color plano de relleno se
    // ve como un rectángulo café que de pronto se convierte en foto; una
    // versión diminuta de la propia imagen ya tiene su composición, así que
    // la transición se lee como que la foto entra en foco. A 24px de ancho
    // pesa medio kilobyte y viaja dentro del HTML, sin pedir nada a la red.
    const diminuta = await imagen
      .clone()
      .resize(24, null, { fit: 'inside' })
      .blur(1.4)
      .jpeg({ quality: 42 })
      .toBuffer();
    const marcador = `data:image/jpeg;base64,${diminuta.toString('base64')}`;

    manifiesto.push({
      id: base,
      ancho: meta.width,
      alto: meta.height,
      proporcion: Number((meta.width / meta.height).toFixed(4)),
      color,
      marcador,
      anchos: ANCHOS.filter((a) => a <= meta.width),
    });

    console.log(`${base}  ${meta.width}x${meta.height}  ${color}`);
  }

  await writeFile(
    MANIFIESTO,
    JSON.stringify(manifiesto, null, 2) + '\n',
    'utf8'
  );
  console.log(`\n${manifiesto.length} fotos procesadas.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
