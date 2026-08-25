/**
 * Datos de la iglesia. Este archivo es el único lugar donde se editan los
 * textos fijos, la dirección y los enlaces — no se repiten en los componentes.
 */

export const sitio = {
  nombre: 'Iglesia Bautista Buenos Aires',
  nombreCorto: 'IBBA',
  lema: 'Amamos a Dios, servimos a todos',
  ciudad: 'Nogales, Sonora',
  descripcion:
    'Iglesia Bautista Buenos Aires en Nogales, Sonora. Escuela dominical, servicio de adoración, reuniones de jóvenes y programas para niños. Te esperamos.',

  direccion: {
    calle: 'Sierra Nacozari #432',
    colonia: 'Col. Buenos Aires',
    ciudad: 'Nogales',
    estado: 'Sonora',
    pais: 'México',
    mapa: 'https://maps.app.goo.gl/sj1vjGsVXhkn1B7t8',
  },

  /** Sonora no aplica horario de verano: siempre UTC-7. */
  zonaHoraria: 'America/Hermosillo',

  redes: [
    {
      id: 'instagram' as const,
      nombre: 'Instagram',
      usuario: '@ibba.nogales',
      url: 'https://www.instagram.com/ibba.nogales/',
    },
    {
      id: 'facebook' as const,
      nombre: 'Facebook',
      usuario: 'IBBA.Nogales',
      url: 'https://www.facebook.com/IBBA.Nogales',
    },
    {
      id: 'tiktok' as const,
      nombre: 'TikTok',
      usuario: '@ibbanogales',
      url: 'https://www.tiktok.com/@ibbanogales',
    },
  ],

  navegacion: [
    { texto: 'Horarios', ancla: '#horarios' },
    { texto: 'Nosotros', ancla: '#nosotros' },
    { texto: 'Redes', ancla: '#redes' },
    { texto: 'Ubicación', ancla: '#ubicacion' },
  ],
} as const;

export const direccionCompleta = [
  sitio.direccion.calle,
  sitio.direccion.colonia,
  `${sitio.direccion.ciudad}, ${sitio.direccion.estado}`,
  sitio.direccion.pais,
].join(', ');
