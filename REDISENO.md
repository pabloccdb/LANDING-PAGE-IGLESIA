# Plan de rediseño — IBBA Nogales

Dirección visual elegida: **La Biblia anotada**.
Proceso: Impeccable (`/impeccable`), modo **Persuade**.
Semilla de dirección: `379c6464`.

---

## 0. Cómo se eligió

Impeccable no deja empezar a maquetar sin decidir primero el mundo visual, y
prohíbe expresamente que ese mundo salga de mi ranking (siempre cae en lo
mismo). Su dado asignó la dirección 4 de siete que derivé de la cultura real
del público de Nogales. **Tú tomaste la 1 en su lugar**, y la elección del
usuario manda sobre el dado.

Las siete que construí, ordenadas por resonancia:

1. **La Biblia anotada** ← elegida por ti
2. El boletín dominical
3. El rótulo de barrio pintado a mano
4. El volante fotocopiado / risografía ← la que asignó el dado
5. El cancionero / himnario
6. Papel picado y fiesta patronal
7. Señalética de horarios

Los tres retadores que repartió el catálogo, con veredicto antes de tomarles
nada prestado:

| Retador | Veredicto | Qué le tomamos |
|---|---|---|
| Sala Memphis Milano | **Descartado** — pierde en identificación y en claridad | Su valentía: cada sección es un objeto distinto, no tarjetas clonadas |
| Diagrama de transporte nocturno | **Competitivo** — gana en claridad de producto | El cruce: el miércoles es literalmente dos líneas encontrándose en una estación |
| Portal WebGL con shaders | **Descartado** — esconde la oferta y castiga los datos móviles | Su compromiso: la primera vista es a sangre, no un logotipo centrado |

Esas tres cosas ya están incorporadas al plan de abajo, marcadas como
**[alza]**.

---

## 1. Contrato de dirección

Este bloque va como comentario HTML en el `<body>` del layout, para que
sobreviva a la compilación y cualquiera pueda auditar el resultado contra él.

**TESIS.** La página es una Biblia de estudio usada: no el libro nuevo de la
librería, sino el que alguien carga desde hace años, con el lomo vencido, los
márgenes escritos y las pestañas de colores. Rechaza el arreglo por defecto del
rubro — foto de stock, versículo centrado sobre un atardecer, botón "Planifica
tu visita" — porque ese arreglo dice "iglesia genérica" y este dice "esta
iglesia, esta gente".

**MUNDO PROPIO.** Papel de Biblia (fino, cálido, ligeramente translúcido) contra
azul marino. Columna de texto estrecha con **margen ancho a la izquierda** donde
viven las anotaciones: números de versículo, notas a mano, pestañas. Subrayados
que se dibujan solos al entrar en pantalla. Las fotos van a sangre, sin marco,
cortando la columna como una lámina intercalada. Sellos de fecha. Nada de
tarjetas con sombra: los bloques se separan por filetes y espacio, como en un
libro.

**HISTORIA.** El visitante entiende que aquí hay gente real que estudia en
serio y se acompaña; cree que puede llegar sin saber nada y sin sentirse fuera
de lugar; y pulsa **Cómo llegar** o se aprende el horario del domingo.

**PRIMERA VISTA.** A sangre, la foto de la congregación completa, en duotono
azul marino. Encima, alineado al margen izquierdo y no centrado: el lema en
display grande, con el subrayado dibujándose bajo "servimos a todos" al cargar.
El margen izquierdo lleva la referencia de la iglesia como si fuera una cita.
Acción principal abajo a la izquierda, dentro de la misma columna, nunca
flotando en el centro. **[alza del portal WebGL]** la foto ocupa el viewport
completo desde el primer píxel.

**FORMA.** La Biblia anotada, posición 1 de mi lista ordenada, semilla
`379c6464`.

**FINISH.** unreviewed and undocumented is unfinished; this build ends with the
finish review, the verdict, DESIGN.md, and every shipping raster carrying its
provenance.

---

## 2. Las fotos dentro del viaje, no en una galería

Tu punto 4 es el que decide la estructura. Las fotos **no** van en una rejilla
al final: interrumpen la lectura, como láminas intercaladas en un libro.

Reglas:

- **A sangre, siempre.** Ninguna foto lleva marco, borde ni sombra. Rompe la
  columna de texto de lado a lado.
- **Duotono azul marino** en las que hacen de fondo con texto encima; a color
  pleno las que se leen como lámina.
- **Cada foto entra con un movimiento propio**: la imagen se desplaza más lento
  que el texto (parallax corto, 8–12%), de modo que el papel avanza y la lámina
  se queda un momento.
- **Con pie de foto real**, tomado del texto original de la publicación de
  Facebook, en letra pequeña al margen. Es lo que la vuelve documento y no
  decoración.

Recorrido propuesto:

| Momento | Foto | Función |
|---|---|---|
| Primera vista | Congregación completa | Prueba de que hay gente |
| Antes de horarios | Manos y Biblia con lápiz | Transición: aquí se estudia |
| Dentro del miércoles | Niños / programa infantil | El argumento de la familia |
| Antes de Nosotros | Congregación de espaldas hacia el altar | Punto de vista del que llega |
| Cierre, antes del pie | Grupo, a color pleno | Se despide con caras |

**[alza de Memphis]** Cada sección es un objeto impreso distinto — una página
de estudio, una tarjeta de notas rellenada, una lámina — no cinco tarjetas
iguales con distinto contenido.

## 3. Los horarios como tarjeta de notas

La sección de horarios se dibuja como la **tarjeta de asistencia** que aparece
en las propias fotos de la iglesia: campos, líneas punteadas, casillas, letra
mecanografiada.

**[alza del diagrama de transporte]** El miércoles se dibuja como un **cruce**:
dos líneas que llegan a la misma estación a las 6:30. Es la forma más clara de
decir "los papás y los niños, a la misma hora, bajo el mismo techo" sin
escribirlo como nota al pie.

## 4. Movimiento

Escaso y con significado. Nada de animación decorativa.

| Momento | Qué pasa | Por qué |
|---|---|---|
| Al cargar | El subrayado se dibuja bajo el lema | Marca la frase que define a la iglesia |
| Al entrar cada sección | Las notas del margen aparecen desde el borde | Imita anotar mientras se lee |
| Fotos | Parallax corto | Da peso físico a la lámina |
| Próximo servicio | Punto que late | Señal de que el dato es en vivo |
| Todo | Se apaga con `prefers-reduced-motion` | Ya implementado |

## 5. Qué se conserva y qué se reemplaza

**Se conserva** (verdad de producto, no se toca sin permiso):
horarios, dirección, enlaces de redes, decisión de no poner teléfono, la
sección de redes como obligatoria, la lógica del próximo servicio, el JSON-LD,
la auditoría automática, el pipeline del logotipo y el de fotos.

**Se reemplaza** (el mundo visual anterior es evidencia, no autoridad):
el aurora con manchas en deriva, el cristal, las tarjetas con sombra, la
rejilla bento, el degradado en los titulares, Calistoga + Inter.

## 6. Fases

| Fase | Qué |
|---|---|
| R1 | Tokens del mundo nuevo: papel, tintas, retícula de columna + margen |
| R2 | Tipografía: display con carácter para el lema, texto para lectura larga |
| R3 | Primera vista a sangre con la foto y el subrayado que se dibuja |
| R4 | Componente de lámina fotográfica con parallax y pie de foto |
| R5 | Horarios como tarjeta de notas, con el cruce del miércoles |
| R6 | Nosotros, redes y ubicación traducidos al mundo nuevo |
| R7 | Detector mecánico de Impeccable + auditoría propia + revisión de cierre |
| R8 | DESIGN.md escrito desde lo construido, no antes |

---

## 7. Logotipo — resuelto

De los dos archivos entregados, el bueno es **`Code_Generated_Image.png`**:
tiene transparencia real. El de Gemini es un JPEG con el cuadriculado de
transparencia quemado en los píxeles, así que no sirve como asset; queda en
`logo-fuente/` solo como referencia de diseño.

Correcciones aplicadas (`npm run logo`):

- **La barra vertical suelta del borde derecho se eliminó.** El script detecta
  dónde termina el logotipo buscando un hueco horizontal ancho: lo que cuelga
  después es el defecto.
- **Se vectorizó a SVG.** El original mide 609px, insuficiente para un titular
  a pantalla completa. Las formas son geometría limpia, así que se trazan y el
  logotipo queda nítido a cualquier tamaño en 5 KB.
- **El SVG usa `currentColor`** y va incrustado en el HTML, no como `<img>`:
  un mismo archivo sirve en blanco sobre azul y en azul sobre claro, sin
  duplicar assets ni pedir una segunda descarga.
- Se borraron los seis PNG reconstruidos anteriores, que ya no hacen falta.

La forma correcta quedó registrada: el punto de la "i" es un **disco sólido
con la cruz calada en negativo**, no el anillo con trazos que había
reconstruido antes a partir del archivo de corte.

## 8. Bloqueado, esperando algo tuyo

1. **Selección final de fotos.** Hay 47 fotos a 2048px en tres hojas de
   contacto numeradas (`fotos/hoja-contacto-1..3.jpg`). Dime cuáles descartar.
2. **Texto de "Nosotros".** Sigue siendo borrador mío.
3. **Dos contradicciones encontradas en el propio Facebook** (ver abajo).

## 9. Contradicciones encontradas en el material de la iglesia

Al recorrer Facebook aparecieron gráficos propios que no coinciden con lo que
me diste. Probablemente son viejos, pero conviene resolverlo porque están
publicados y confunden:

| Fuente | Dice | Nosotros usamos |
|---|---|---|
| Foto 019 | Miércoles 7PM · Domingos 10AM | Miércoles 6:30 PM · Domingo 11 AM y 12 PM |
| Foto 020 | Miércoles 7PM · Domingos 10AM · **Tel. (631) 129 4816** | Sin teléfono |
| Foto 021 | Miércoles 7pm · Sábado 6pm · Domingo 10:30 · **Tel. (631) 312 3077** | Sábado 5 PM |
| Biografía de Instagram | Sábados 5:30 PM | Sábado 5:00 PM |

Además, la **foto 014 muestra un logotipo distinto**: una "B" azul con
hexágonos y el texto "Somos Alegres". No es el wordmark "ibba". Vale la pena
aclarar si es de otra iglesia, de un ministerio interno, o una versión
descartada.
