/**
 * Selección curada de fotografías y su papel en el recorrido.
 *
 * No es una galería: cada foto tiene un puesto y una razón. Se eligieron a
 * mano entre las 47 descargadas del Facebook de la iglesia, descartando
 * carteles, capturas de pantalla y las gráficas de horarios antiguas (que
 * además contradicen los horarios vigentes).
 *
 * `id` corresponde a un archivo de `public/fotos/` y a una entrada de
 * `fotos.json`, de donde salen medidas y color dominante.
 */

export interface Momento {
  id: string;
  /** Texto alternativo. Describe lo que se ve, no lo que significa. */
  alt: string;
  /** Nota manuscrita al margen. Se omite cuando la foto habla sola. */
  nota?: string;
  /** Encuadre preferido cuando la foto se recorta. */
  foco?: string;
  /**
   * Encuadre para pantallas angostas. Una foto apaisada metida en un hueco
   * vertical de celular pierde el 70% de su alto, así que casi siempre
   * necesita un punto de mira distinto al de escritorio.
   */
  focoMovil?: string;
}

/** Primera vista: la congregación completa. */
export const portada: Momento = {
  id: 'ibba-011',
  alt: 'La congregación de IBBA reunida, muchos con playeras de equipo ibba',
  foco: 'center 35%',
  // En vertical el recorte es brutal: se sube el punto de mira para no
  // cortar las caras de la fila de atrás.
  focoMovil: 'center 28%',
};

/**
 * Los cuatro cortes a sangre que interrumpen la lectura. Van repartidos
 * entre las secciones, no agrupados: son el pulso del recorrido.
 */
export const cortes: Record<string, Momento> = {
  // Entre el lema y los horarios: la iglesia con la gente adentro.
  reunion: {
    id: 'ibba-028',
    alt: 'La congregación de espaldas, de frente al escenario durante el servicio',
    nota: 'Domingo, 12:00',
    // El predicador está muy arriba en el encuadre: recortar por el centro
    // le corta la cabeza. Verificado con scripts/revisar-fotos.mjs.
    foco: 'center 22%',
    // En móvil el hueco es casi cuadrado y recorta por los lados: centrado
    // dejaba fuera al predicador, que está a la izquierda del encuadre.
    focoMovil: '30% 18%',
  },
  // Antes de "Nosotros": un rostro. La foto anterior (016) se descartó por
  // resolución: 960px de ancho se ven pixelados a sangre.
  adoracion: {
    id: 'ibba-034',
    alt: 'Un hermano de la congregación hablando con el micrófono en la mano',
    nota: 'sin ensayar',
    foco: 'center 30%',
    focoMovil: 'center 25%',
  },
  // Cierre de "Nosotros": la congregación entera, de todas las edades. Es la
  // imagen que sostiene el texto de arriba ("los dos caben").
  generaciones: {
    id: 'ibba-015',
    alt: 'La congregación reunida, de todas las edades, posando en el salón',
    nota: 'de todas las edades',
    foco: 'center 40%',
    focoMovil: 'center 38%',
  },
  // Antes de la ubicación: la gente que te vas a encontrar al llegar.
  // (Se descartó la foto de la fachada con la lona: material viejo.)
  edificio: {
    id: 'ibba-012',
    alt: 'El equipo de servicio de la iglesia reunido, con playeras verdes',
    nota: 'Sierra Nacozari 432',
    foco: 'center 32%',
    focoMovil: 'center 30%',
  },
};

/**
 * Detalles pequeños que se intercalan dentro del texto, como una foto que
 * alguien dejó entre las páginas. Son las de manos, lápiz y Biblia: el
 * material que le da su nombre a todo el diseño.
 */
export const detalles: Record<string, Momento> = {
  biblia: {
    id: 'ibba-030',
    alt: 'Manos sosteniendo una Biblia muy usada, subrayando con lápiz',
    nota: 'subrayada de tanto usarla',
  },
  apuntes: {
    id: 'ibba-025',
    alt: 'Una tarjeta de notas del sermón junto a un teléfono con la Biblia abierta',
    nota: 'la tarjeta de cada domingo',
  },
  estudio: {
    id: 'ibba-026',
    alt: 'Un joven tomando apuntes durante el estudio bíblico',
  },
  jovenes: {
    // Retrato directo y cálido. La 037 tiene mejor sonrisa pero es vertical
    // y en el marco 4/3 de las fichas perdería medio encuadre.
    id: 'ibba-038',
    alt: 'Una joven de la iglesia sonriendo a la cámara durante una reunión',
    foco: 'center 35%',
  },
  ensenanza: {
    id: 'ibba-022',
    alt: 'El pastor predicando con micrófono frente a la pantalla',
  },
  ninos: {
    id: 'ibba-013',
    alt: 'Familias y niños de la iglesia posando juntos en una celebración',
  },
};

/** Fotos asociadas a cada día de servicio, para las fichas de horario. */
export const porDia: Record<number, Momento> = {
  3: detalles.ninos,
  6: detalles.jovenes,
  0: detalles.estudio,
};
