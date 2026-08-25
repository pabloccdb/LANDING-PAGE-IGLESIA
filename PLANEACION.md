# Planeación — Landing Page · Iglesia Bautista Buenos Aires (IBBA)

**Ubicación:** Nogales, Sonora
**Lema:** *Amamos a Dios, servimos a todos*
**Fecha del documento:** 2026-08-03

---

## Estado de ejecución

**Fases 1 a 6: construidas.** El sitio corre, compila y pasa la auditoría
automática. Ver [README.md](README.md) para cómo arrancarlo y editarlo.

| Fase | Estado |
|---|---|
| 1 · Fundaciones (Astro + Tailwind, tokens, logotipo) | ✅ |
| 2 · Hero y navegación | ✅ |
| 3 · Horarios + próximo servicio | ✅ |
| 4 · Nosotros, ubicación, pie | ✅ |
| 5 · Redes, Etapa A | ✅ |
| 6 · Pulido, SEO, accesibilidad | ✅ |
| 7 · Redes, Etapa B (APIs) | Script listo; faltan los tokens |

Pendiente de contenido: el texto de "Nosotros" es un borrador que hay que
aprobar o reescribir, y no hay fotografías (decisión tomada).

---

## 0. Estado del entorno (ya listo)

Se instalaron los dos sistemas de skills solicitados, y quedan trabajando en conjunto:

| Skill pack | Origen | Rol en este proyecto |
|---|---|---|
| **superpowers** (`obra/superpowers`) | 14 skills | Método de trabajo: `brainstorming` → `writing-plans` → `executing-plans` → `test-driven-development` → `verification-before-completion` |
| **ui-ux-pro-max** (`nextlevelbuilder/ui-ux-pro-max-skill`) | actualizado a última versión + familia `ckm-*` | Decisiones visuales: paletas, pares tipográficos, tokens de diseño, guías UX, componentes |

Skills instaladas en `~/.agents/skills` y enlazadas a `~/.claude/skills` (misma convención que las que ya tenías).

**Cómo se combinan:** superpowers define *el proceso* (fases, planes verificables, criterios de terminado); ui-ux-pro-max define *el resultado visual* (tokens, estilo, accesibilidad). En cada fase de construcción se invoca `ui-ux-pro-max` antes de escribir componentes, y `verification-before-completion` antes de cerrar la fase.

**Activo existente:** `AMAMOS A DIOS SERVIMOS A TODOS.png` — logotipo tipo wordmark "ibba" en contorno blanco, con una cruz dentro del punto de la "i". Es un logo **blanco**: solo se ve correctamente sobre fondo azul marino o sobre foto oscurecida. Se necesitará derivar una versión en azul marino sólido para fondos blancos (tarea de la Fase 1).

---

## 1. Objetivo del sitio

Una sola página (one-page, con scroll y anclas) que responda en menos de 10 segundos a las tres preguntas de un visitante nuevo:

1. ¿Qué es esta iglesia y qué cree? → Hero con foto + lema
2. ¿Cuándo puedo venir? → Bloque de horarios, sin ambigüedad
3. ¿Cómo se ve la vida de la iglesia hoy? → Últimas publicaciones reales de redes sociales

**Audiencias:** (a) visitante que busca iglesia en Nogales, (b) miembro que confirma horarios, (c) persona que llega desde Instagram/TikTok y quiere ubicación.

**Métrica de éxito:** clics a "Cómo llegar" y a las redes sociales; que nadie tenga que preguntar horarios por mensaje.

---

## 2. Identidad visual

### Paleta (azul marino + blanco)

Tokens semánticos, escritos como variables CSS desde el arranque:

Valores definitivos (en `src/styles/global.css`). La escala se aclaró respecto
al primer borrador: el azul original se leía casi negro.

```css
@theme {
  --color-navy-950: #0B1F3D;  /* fondos más profundos, base del aurora */
  --color-navy-900: #12305C;  /* superficie oscura principal */
  --color-navy-800: #1A3F73;
  --color-navy-700: #23538F;  /* texto azul sobre blanco, botones */
  --color-navy-600: #2E67AC;  /* rótulos, hover */
  --color-navy-500: #4287CF;  /* manchas de luz del aurora */
  --color-navy-100: #E7EEF9;

  --color-hueso: #F7F9FC;     /* fondo de página, evita el blanco cegador */

  --color-oro-500: #C9A227;   /* acento: botón "Cómo llegar" */
  --color-oro-400: #E0BE4F;
  --color-oro-300: #F0D98A;   /* acento sobre fondo oscuro */

  --color-tinta: #10233F;
  --color-tinta-suave: #4A5A73;
}
```

Regla de uso **60 / 30 / 10**: 60% blanco/hueso, 30% azul marino, 10% dorado.
El dorado evita que el azul+blanco puro se lea corporativo y frío.

**Accesibilidad — verificado, no supuesto.** `npm run revisar` mide el contraste
real de cada nodo de texto en el navegador, en tres anchos. Todo pasa AA (4.5:1).
Hallazgos que salieron de ahí y se corrigieron:

- el dorado de marca no alcanza 4.5:1 como texto sobre claro; la etiqueta
  "Niños" usa una variante oscurecida (`#6F5610`) que conserva el matiz;
- los textos del pie a `white/40` y `white/50` no pasaban sobre el azul
  aclarado; subieron a `/60` y `/65`.

Los titulares con degradado recortado (`color: transparent`) no se pueden medir
automáticamente: el script los aparta y los reporta para revisión a ojo, en
lugar de ignorarlos en silencio.

### Tipografía

- **Títulos:** *Calistoga* — serif de display con calidez humana, elegida desde
  la base de pares tipográficos de `ui-ux-pro-max`.
- **Cuerpo e interfaz:** *Inter*.
- Escala fluida con `clamp()`: el titular del hero va de 2.75rem a 6rem sin
  puntos de quiebre manuales.
- Solo los pesos usados, con `font-display: swap`.

### Tono visual — Aurora + Bento

Dirección definitiva: **Aurora UI sobre base oscura, con rejilla bento y
superficies de cristal.** Las secciones alternan oscuro y claro; las oscuras
llevan manchas de color en deriva lenta detrás del contenido.

Efectos implementados:

| Efecto | Dónde | Nota técnica |
|---|---|---|
| Manchas aurora en deriva | Hero, Nosotros, pie | Solo se anima `transform` (va en GPU); animar `background-position` provocaría repintados constantes |
| Grano fino | Fondos oscuros | SVG `feTurbulence` en línea, en `mix-blend-mode: overlay`. Quita el aspecto de degradado digital plano y disimula el bandeado |
| Texto en degradado | Titulares del hero y de "Nosotros" | Con respaldo: si el navegador no soporta `background-clip: text`, el texto conserva su color sólido y nunca queda invisible |
| Cristal (`backdrop-blur`) | Barra fija, píldoras, botón secundario | |
| Elevación al pasar el puntero | Tarjetas | Traslación de 4px + expansión de sombra, 350ms |
| Filo superior luminoso | Tarjetas | Degradado de 1px que aparece al pasar el puntero |
| Halo de color por red | Tarjetas de redes | Cada red se enciende con su propio color sin romper la paleta |
| Marco en degradado | Mapa | Padding de 1px con fondo degradado — no se puede lograr con `border` |
| Revelado al hacer scroll | Todas las secciones | `IntersectionObserver`, con cascada por grupo de hermanos |

**Rejilla bento de horarios** (3 columnas en escritorio):

```
┌───────────┬───────────┬───────────┐
│ Miércoles │  Familia  │  Sábado   │
├───────────┴───────────┴───────────┤
│            Domingo                │
└───────────────────────────────────┘
```

La tarjeta de familia va pegada al miércoles porque habla de ese horario, y el
domingo ocupa la fila completa porque es el día principal: la rejilla comunica
la jerarquía sin necesidad de escribirla.

**Movimiento reducido:** con `prefers-reduced-motion: reduce` se apagan todas
las animaciones decorativas, pero ningún contenido queda oculto. Los elementos
del revelado nacen visibles y solo se ocultan si hay JavaScript, para que sin
JS el contenido siga estando ahí para el usuario y para Google.

Sin fotografía en el hero (decisión tomada), el peso visual lo cargan el
logotipo, la tipografía y el color — de ahí el titular a gran tamaño.

---

## 3. Estructura de la página

### 3.1 Hero (primera vista)

- **Fondo oscuro sólido** (sin foto): degradado sutil de `--navy-900` a `--navy-800`, a pantalla completa u 85vh. El logotipo blanco de contorno se luce exactamente sobre esta base — es su fondo natural.
- Logotipo `ibba` en blanco, grande y centrado.
- Textura opcional muy discreta para que el fondo no se vea plano: viñeta radial suave, o un patrón de cruz a 3% de opacidad. Nada más.
- Titular: **AMAMOS A DIOS, SERVIMOS A TODOS**
- Subtítulo: *Iglesia Bautista Buenos Aires · Nogales, Sonora*
- Dos botones: **Ver horarios** (primario) y **Cómo llegar** (secundario, abre Google Maps).
- Indicador de scroll discreto.
- Barra de navegación sticky que aparece al hacer scroll: Inicio · Horarios · Nosotros · Redes · Ubicación.

### 3.2 Horarios de servicios

El bloque más importante. Presentación en tarjetas agrupadas por día, no en tabla — se lee mejor en móvil.

| Día | Servicio | Hora | Para |
|---|---|---|---|
| Miércoles | Miércoles de Oración | 6:30 PM | Adultos |
| Miércoles | Miércoles con Jesús | 6:30 PM | Niños |
| Sábado | Reunión de Jóvenes | 5:00 PM | Jóvenes |
| Domingo | Escuela Dominical | 11:00 AM | Toda la familia |
| Domingo | Servicio de Adoración | 12:00 PM | Toda la familia |

**Miércoles (confirmado):** son **dos reuniones simultáneas**, ambas a las 6:30 PM — *Miércoles de Oración* para adultos y *Miércoles con Jesús* para niños. Se presentan como un solo bloque **"Miércoles · 6:30 PM"** con dos tarjetas dentro, cada una con su etiqueta de público.

Esto es un argumento de venta fuerte y hay que redactarlo así en la página, no como dos renglones sueltos: **una familia puede venir junta el miércoles — los papás a orar y los niños a su propio programa, a la misma hora.** Es exactamente lo que una mamá con hijos necesita saber antes de decidir si viene.

Cada tarjeta lleva una etiqueta de público (Adultos · Niños · Jóvenes · Toda la familia), lo que hace que los cinco servicios se entiendan de un vistazo.

Extra de alto valor: un badge dinámico **"Próximo servicio: Domingo, Escuela Dominical — 11:00 AM"** calculado en el navegador con la hora local. Es barato de implementar y muy útil.

### 3.3 Nosotros (breve)

3–4 líneas sobre la iglesia y en qué cree. Es la sección que convierte al visitante dudoso. Requiere texto tuyo — se deja placeholder marcado.

### 3.4 Redes sociales — últimas publicaciones (ver sección 4)

Tres columnas en escritorio, carrusel en móvil: Instagram · Facebook · TikTok, cada una mostrando su publicación más reciente con fecha.

**Sección confirmada como obligatoria.** No se recorta ni se pospone: es la que demuestra que la iglesia está viva y activa hoy. Si la automatización de la Fase 7 se complica, se lanza igual con la Etapa A (sección 4).

### 3.5 Ubicación y contacto

**Dirección (confirmada):**

> Sierra Nacozari #432
> Col. Buenos Aires
> Nogales, Sonora, México

**Enlace de Google Maps:** https://maps.app.goo.gl/sj1vjGsVXhkn1B7t8

Contenido de la sección:
- Mapa embebido (iframe de Google Maps) con **carga diferida**: no se carga hasta que el usuario hace scroll hasta ahí. Un iframe de Maps cargado de entrada arruina el rendimiento de la página.
- Dirección en texto, seleccionable y copiable.
- Botón grande **"Cómo llegar"** que abre el enlace de arriba — en móvil abre directo la app de Google Maps con la navegación lista. Este es el botón más importante de la sección; el mapa embebido es secundario.
- **Sin teléfono** (decisión tomada). El contacto se canaliza por las redes sociales.

**Consecuencia a tener presente:** sin teléfono, la única vía de contacto son los mensajes de Instagram, Facebook y TikTok. Si nadie revisa esos buzones con regularidad, un visitante que quiera preguntar algo se queda sin respuesta. Vale la pena definir quién los atiende, o agregar más adelante un WhatsApp de la iglesia — se añade en 10 minutos cuando lo decidas.

Para reforzar el contacto sin teléfono, los íconos de redes de esta sección se muestran grandes y con etiqueta ("Escríbenos por Instagram"), no solo como iconitos decorativos.

### 3.6 Footer

Logo en blanco sobre `--navy-900`, íconos de las tres redes, lema, año.

---

## 4. Últimas publicaciones automáticas (el punto técnico crítico)

Esto es lo más delicado del proyecto y conviene ser franco sobre el estado real de estas plataformas en 2026:

| Red | ¿Se puede leer "el último post" automáticamente? | Requisito |
|---|---|---|
| **Instagram** | Sí | Cuenta **Business o Creator** vinculada a una Página de Facebook + app de Meta + Instagram Graph API (`/me/media`). Instagram Basic Display fue descontinuada. Token de larga duración: 60 días, hay que renovarlo. |
| **Facebook** | Sí | Misma app de Meta, Page Access Token, endpoint `/{page-id}/posts`. Requiere revisión de la app para los permisos `pages_read_engagement`. |
| **TikTok** | Parcial | La **Display API** de TikTok requiere aprobación de la app y da la lista de videos del usuario autenticado. **No existe** endpoint público para "el último video" sin ese proceso. El `oEmbed` de TikTok solo funciona si ya conoces la URL del video. |

### Arquitectura propuesta

No llamar a las APIs desde el navegador (expondría los tokens y sería lento). En su lugar:

```
[Cron cada 30 min] → [Función serverless] → llama Meta Graph API + TikTok API
                                          → normaliza a un JSON simple
                                          → guarda en caché / archivo estático
                                                    ↓
                            [Landing page] lee ese JSON → render instantáneo
```

Ventajas: los tokens nunca salen del servidor, la página carga rápido, y si una API falla la página sigue mostrando el último contenido bueno en caché.

**Formato normalizado** (idéntico para las tres redes, así el componente de tarjeta es uno solo):

```json
{
  "red": "instagram",
  "url": "https://...",
  "miniatura": "https://...",
  "texto": "...",
  "fecha": "2026-08-01T18:30:00Z",
  "tipo": "imagen | video | carrusel"
}
```

### Estrategia por etapas (importante)

Conseguir la aprobación de las apps de Meta y TikTok toma días o semanas. Por eso el plan **no bloquea el lanzamiento** en eso:

- **Etapa A — lanzamiento:** widgets/embeds oficiales de cada red (Instagram embed, Facebook Page Plugin, TikTok embed) más un archivo `redes.json` editable a mano. Funciona el día 1, cero aprobaciones. Desventaja: los embeds nativos son lentos y no respetan la paleta, así que se cargan de forma diferida y dentro de tarjetas propias.
- **Etapa B — automatización real:** una vez aprobadas las apps, la función serverless llena el mismo `redes.json`. **El front-end no cambia ni una línea**, porque el contrato de datos es el mismo desde el inicio.

**Requiere de tu parte:** acceso de administrador a la Página de Facebook y a la cuenta de Instagram (`@ibba.nogales`), y a la cuenta de TikTok (`@ibbanogales`), para crear las apps y generar los tokens.

**Advertencia de mantenimiento:** los tokens de Meta caducan cada 60 días. El plan incluye renovación automática programada más un aviso por correo si falla — sin eso, la sección de redes se queda congelada silenciosamente a los dos meses.

---

## 5. Stack técnico recomendado

- **Astro** para la página. Genera HTML estático (rapidísimo, ideal para SEO local) y permite islas interactivas donde se necesiten. Alternativa si prefieres Vue: Nuxt en modo estático.
- **Tailwind CSS** con los tokens de la sección 2 mapeados en la configuración.
- **Netlify** o **Vercel** para hosting + funciones serverless + cron. Plan gratuito suficiente.
- Dominio propio recomendado (p. ej. `ibbanogales.org`).

**Justificación:** es una landing con contenido mayormente estático y un solo punto dinámico. Un CMS completo o React con base de datos sería sobre-ingeniería y encarecería el mantenimiento.

---

## 6. Fases de trabajo

### Fase 1 — Fundaciones
- Inicializar proyecto Astro + Tailwind, estructura de carpetas.
- Definir tokens de diseño en `tailwind.config` y CSS.
- Procesar el logotipo: exportar SVG limpio en blanco (uso principal, sobre fondo oscuro), generar variante en azul marino sólido para las secciones claras, favicon y `apple-touch-icon`.
- **Entregable:** proyecto que arranca en local con la paleta y tipografía aplicadas.

### Fase 2 — Hero y navegación
- Hero responsivo con foto, overlay, logo, lema y CTAs.
- Navbar sticky con scroll suave a anclas.
- **Verificación:** legibilidad AA del texto sobre la foto en móvil y escritorio.

### Fase 3 — Horarios
- Componente de tarjeta de servicio, agrupación por día.
- Badge de "próximo servicio" con cálculo de hora local.
- **Verificación:** los cinco servicios aparecen correctos; el badge acierta probado en distintos días/horas.

### Fase 4 — Nosotros, ubicación y footer
- Sección de texto, mapa con carga diferida, footer con redes.

### Fase 5 — Redes sociales, Etapa A
- Contrato `redes.json` + componente único de tarjeta.
- Embeds oficiales con carga diferida y respaldo si la red no carga.
- **Verificación:** la página no se rompe ni se ralentiza si Instagram o TikTok no responden.

### Fase 6 — Pulido y lanzamiento
- Rendimiento (objetivo Lighthouse ≥ 90 en móvil), imágenes en WebP/AVIF con tamaños responsivos.
- SEO local: metadatos, Open Graph, y `schema.org/Church` con los horarios — hace que Google muestre los servicios directamente en resultados.
- Accesibilidad: navegación por teclado, textos alternativos, `prefers-reduced-motion`.
- Despliegue y dominio.

### Fase 7 — Redes sociales, Etapa B (posterior al lanzamiento)
- Apps de Meta y TikTok, permisos, tokens de larga duración.
- Función serverless + cron + renovación automática de tokens + alerta de fallo.

---

## 7. Lo que necesito de ti

**Resueltos — ya no hay bloqueantes. Se puede iniciar la Fase 1.**
- ~~Fotografía del edificio~~ → omitida. El hero va con fondo oscuro sólido y el logotipo.
- ~~Aclaración de los miércoles~~ → dos reuniones simultáneas, adultos y niños.
- ~~Dirección y teléfono~~ → Sierra Nacozari #432, Col. Buenos Aires, Nogales, Sonora. Sin teléfono, por decisión.
- ~~¿Se queda la sección de redes?~~ → sí, obligatoria.

**Necesario más adelante (no bloquea el inicio):**
1. Texto de la sección "Nosotros" (3–4 líneas) — puedo redactar un borrador y tú lo corriges.
2. Nombre del pastor, si quieres incluirlo.
3. Accesos de administrador a Facebook, Instagram y TikTok (solo para la Fase 7).
4. ¿Quieres dominio propio? ¿Alguna preferencia de nombre?
5. ¿Agregamos un WhatsApp de contacto? (ver sección 3.5)

**Decisiones que puedes tomar ahora:**
- ¿Incluimos el acento dorado o mantenemos estrictamente azul marino + blanco?
- ¿Quieres una sección de ofrendas/donaciones en línea?
- ¿Habrá versión en inglés? (Nogales es frontera — puede tener sentido)

---

## 8. Riesgos identificados

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Aprobación de apps Meta/TikTok se retrasa o se niega | Alto | Etapa A con embeds lanza sin depender de ello; el front-end no cambia después |
| Tokens de Meta caducan a los 60 días | Alto (falla silenciosa) | Renovación automática + alerta por correo |
| Embeds de terceros ralentizan la página | Medio | Carga diferida, solo al hacer scroll a la sección |
| Página sin fotos se siente impersonal | Medio | Tipografía grande, buen espaciado y las publicaciones reales de redes aportan el rostro humano. Si más adelante hay fotos, se integran sin rehacer nada |
| Sin teléfono, contacto solo por redes | Medio | Definir quién atiende los mensajes; opción de añadir WhatsApp después |
| Logo solo existe en blanco/contorno | Bajo | Derivar variante azul marino en Fase 1 |

---

## 9. Siguiente paso

Con tus respuestas a los tres puntos bloqueantes de la sección 7, arranco la Fase 1. Si prefieres avanzar ya, puedo iniciar el proyecto con fotos y textos de marcador de posición y sustituirlos después.
