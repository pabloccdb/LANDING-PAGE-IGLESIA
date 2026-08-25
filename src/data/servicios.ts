/**
 * Horarios de servicio.
 *
 * `dia` sigue la numeración de Date.getDay(): 0 = domingo … 6 = sábado.
 * `hora` y `minuto` son hora local de Nogales (America/Hermosillo).
 * Estos mismos datos alimentan las tarjetas, el aviso de "próximo servicio"
 * y el JSON-LD de schema.org, para que nunca se desincronicen.
 */

export type Publico = 'Adultos' | 'Niños' | 'Jóvenes' | 'Toda la familia';

export interface Servicio {
  nombre: string;
  dia: number;
  hora: number;
  minuto: number;
  publico: Publico;
  descripcion: string;
}

export const servicios: Servicio[] = [
  {
    nombre: 'Miércoles de Oración',
    dia: 3,
    hora: 18,
    minuto: 30,
    publico: 'Adultos',
    descripcion: 'Nos reunimos a orar juntos por la iglesia y por la ciudad.',
  },
  {
    nombre: 'Miércoles con Jesús',
    dia: 3,
    hora: 18,
    minuto: 30,
    publico: 'Niños',
    descripcion:
      'Programa para los niños a la misma hora que la reunión de oración.',
  },
  {
    nombre: 'Reunión de Jóvenes',
    dia: 6,
    hora: 17,
    minuto: 0,
    publico: 'Jóvenes',
    descripcion: 'Un espacio para los jóvenes: enseñanza, música y amistad.',
  },
  {
    nombre: 'Escuela Dominical',
    dia: 0,
    hora: 11,
    minuto: 0,
    publico: 'Toda la familia',
    descripcion: 'Clases por edades para estudiar la Biblia a fondo.',
  },
  {
    nombre: 'Servicio de Adoración',
    dia: 0,
    hora: 12,
    minuto: 0,
    publico: 'Toda la familia',
    descripcion: 'El servicio principal de la semana. Todos son bienvenidos.',
  },
];

export const NOMBRES_DIA = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;

/** Códigos de día que usa schema.org/OpeningHoursSpecification. */
const DIAS_SCHEMA = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function formatearHora(hora: number, minuto: number): string {
  const sufijo = hora >= 12 ? 'PM' : 'AM';
  const h12 = hora % 12 === 0 ? 12 : hora % 12;
  const mm = minuto.toString().padStart(2, '0');
  return `${h12}:${mm} ${sufijo}`;
}

/** Agrupa por día conservando el orden litúrgico de la semana: mié, sáb, dom. */
export function serviciosPorDia() {
  const orden = [3, 6, 0];
  return orden
    .map((dia) => ({
      dia,
      nombreDia: NOMBRES_DIA[dia],
      servicios: servicios.filter((s) => s.dia === dia),
    }))
    .filter((grupo) => grupo.servicios.length > 0);
}

export function horariosSchema() {
  return servicios.map((s) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: `https://schema.org/${DIAS_SCHEMA[s.dia]}`,
    opens: `${String(s.hora).padStart(2, '0')}:${String(s.minuto).padStart(2, '0')}`,
    name: s.nombre,
  }));
}
