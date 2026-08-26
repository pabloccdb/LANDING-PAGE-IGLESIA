# DESIGN.md — Iglesia Bautista Buenos Aires

Escrito **después** de construir, describiendo el mundo que quedó en el
código. No es un reglamento previo: si algo aquí no coincide con
`src/styles/global.css`, manda el código y este archivo está desactualizado.

**Mundo:** La Biblia anotada. **Modo:** Persuadir. **Semilla:** `379c6464`.

---

## La idea

La página se lee como la Biblia de estudio de alguien que sí la usa: con
versículos numerados, resaltador encima, notas a lápiz al margen y fotos
metidas entre las hojas.

Lo que rechaza explícitamente: la plantilla de iglesia genérica — foto de
stock, versículo centrado sobre un atardecer, degradado morado, botón
"Planifica tu visita".

**El error que había que evitar:** un tema bookish empuja por reflejo hacia
fondo crema y serif de alto contraste. Ese es el rut, no el mundo. Los
materiales de una Biblia de estudio muy usada son saturados: la tapa de piel
azul marino, el canto dorado, las tintas de resaltador, el listón rojo. De ahí
sale la paleta, y de paso coincide con el azul y blanco de la iglesia.

---

## Color

| Rol | Token | Valor |
|---|---|---|
| Tapa de piel (fondo oscuro) | `--color-tapa` | `#0D2444` |
| Hoja (fondo claro) | `--color-hoja` | `#FBFAF7` |
| Borde de hoja | `--color-hoja-borde` | `#ECE7DC` |
| Canto dorado | `--color-canto` | `#C9A227` |
| Dorado legible como texto | `--color-canto-tinta` | `#7A5C11` |
| Listón | `--color-liston` | `#A3232B` |
| Tinta | `--color-tinta` | `#14202F` |
| Tinta suave | `--color-tinta-suave` | `#5B6675` |
| Lápiz (notas) | `--color-lapiz` | `#656E7D` |
| Resaltador oro / cielo / verde | `--color-marca-*` | `#F5D76E` `#A9D5F0` `#B6E0B0` |

**Estrategia:** paleta completa, pero disciplinada. Las secciones alternan
tapa (oscuro) y hoja (claro); el dorado solo aparece como canto, rótulos y un
CTA; el listón rojo solo en subrayados y en el aviso de próximo servicio.

**Reglas que salieron de medir, no de suponer:**

- El dorado de marca da 2.3:1 sobre la hoja. Como **texto** sobre fondo claro
  se usa `--color-canto-tinta` (6:1). El de marca queda para fondos, cantos y
  detalles.
- Las tintas de resaltador van siempre translúcidas, con `color-mix`, encima
  de texto que ya cumple contraste por sí solo. El resaltador nunca es lo que
  hace legible una palabra.
- `--color-lapiz` funciona sobre hoja, no sobre tapa. En oscuro, las notas van
  con `text-hoja/75`.

---

## Tipografía

| Uso | Familia |
|---|---|
| Escritura (títulos, horas, citas) | **Petrona** |
| Interfaz y cuerpo | **Archivo** |
| Notas a mano | **Caveat** |

Petrona y Archivo se eligieron a propósito fuera de la lista de caras que todo
modelo repite (Fraunces, Playfair, Cormorant, Lora, Space Grotesk, Inter como
display, DM Sans, Outfit…). Petrona tiene la economía de una cara de lectura
larga, que es exactamente lo que es una Biblia.

- Títulos con `clamp()`, sin puntos de quiebre manuales.
- `.columna` limita la lectura a 34rem: medida de columna bíblica, estrecha a
  propósito.
- Los números de versículo (`.versiculo`) van en volada y en dorado.

---

## Lo que Impeccable marcó y se corrigió

Su listón de calidad detectó cuatro fallos en la primera versión:

1. **Rótulos tipo "Capítulo uno" encima de cada título.** Es prohibición
   explícita, no preferencia: *"this one is a ban, not a default: no brief
   earns it back"*. Se sustituyeron por **capitulares iluminadas**, que abren
   el pasaje sin quitarle jerarquía al título.
2. **Numeración de secciones** sin que la secuencia aportara información.
   Fuera, por lo mismo.
3. **Superficies del navegador sin tematizar.** Impeccable lo llama *"la señal
   más barata de que una página fue construida y no ensamblada, y la que los
   modelos se saltan con más fiabilidad"*. Ahora llevan color de marca la
   barra de scroll, el cursor de escritura, la selección, el anillo de foco,
   la separación de los subrayados y las cifras tabulares.
4. **Una entrada idéntica en todas las secciones.** Se eliminó el desvanecido
   genérico. Ahora hay un solo momento de autor y el texto nace visible.

## Materiales y gestos

| Pieza | Qué es | Dónde |
|---|---|---|
| `.fibra` | Grano de papel en `multiply` | Secciones claras |
| `.canto` | Franja dorada del borde de las hojas | Cierre de cada sección oscura |
| `.resaltado` | Trazo de resaltador que se dibuja al entrar en pantalla | Frases clave |
| `.trazo` (Subrayado) | Subrayado SVG con temblor, `stroke-dashoffset` animado | Bajo los títulos de sección |
| `.nota-margen` | Caveat, girada −2.5° | Notas al margen |
| `.foto-guardada` | Sombra corta; la foto va girada 1–2° | Fotos dentro del texto |
| `.pestana` | Pestañas de índice de pulgar | Navegación en escritorio |

**El libro se abre con el scroll.** El visitante llega y ve la Biblia cerrada:
tapa de piel azul marino, doble filete dorado, el logotipo, el marcapáginas
asomando por el canto y el canto de oro en el lomo derecho. Al empezar a bajar,
la tapa gira sobre su lomo izquierdo y descubre la portada. **La abre él.**

El hero mide `100dvh + 62dvh` a propósito: ese recorrido de más es el que abre la
tapa, con el contenido **fijado** mientras tanto, así que el libro termina de
abrirse antes de que la portada empiece a irse. Medido: fijo de 0 a 540px, la
tapa completa a 540px, y a partir de 720px la portada ya se desplaza.

**Cada sección entra como una hoja que se asienta**: llega inclinada 3° hacia
atrás, con el canto del papel iluminado y una sombra que se retira, y baja hasta
quedar plana.

### Por qué el movimiento va en JavaScript y no en `animation-timeline`

Las animaciones ligadas al scroll por CSS son elegantes —las resuelve el
navegador fuera del hilo principal— pero **solo están en un 84% de los
navegadores**: Firefox no las tiene, y en iPhone solo desde iOS 26. Esta página
se ve sobre todo desde el teléfono, así que uno de cada seis visitantes se
quedaría sin la idea que sostiene todo el diseño.

El motor está en `Layout.astro` y es pequeño:

- Un `scroll` agrupado en `requestAnimationFrame` que escribe dos variables en
  la raíz: `--tapa` (0→1, la apertura) y `--leido` (0→1, el marcapáginas). Dos
  escrituras por fotograma; el CSS hace el resto con `calc()`.
- Un `IntersectionObserver` que pone `.asentada` en cada sección al entrar. El
  paso de hoja es una transición normal, no un cálculo por fotograma.

Funciona en cualquier navegador con variables CSS. Sin JavaScript, la tapa nace
oculta —no podría abrirse nunca y taparía la página— y la altura extra del hero
desaparece con ella.

**Movimiento reducido no borra la Biblia.** La primera versión escondía la tapa
entera cuando el sistema pedía menos movimiento. Es un error: esa preferencia
sirve para evitar movimiento grande, no para quitar contenido, y dejaba sin la
idea central justo a quien la tiene activada. Ahora la tapa sigue abriéndose con
el scroll, pero **se disuelve en vez de girar**, y las secciones entran solo con
el velo. Verificado: idéntico comportamiento en ambos modos.

### Dos fallos que costaron encontrarse

- **`overflow-x: hidden` en el `body` rompe `position: sticky`.** Convierte al
  body en contenedor de scroll, y el contenido del hero se iba hacia arriba
  mientras la tapa aún se abría. Se sustituyó por `overflow-x: clip` en la raíz,
  que recorta sin crear contenedor de scroll.
- **La animación de entrada ocurría fuera de pantalla.** Estaba anclada a un
  porcentaje del rango de entrada, que depende del alto de cada sección: en las
  altas se consumía entera antes de que la sección se viera. Medido: terminaba
  con el borde superior todavía a 566px del pie de la ventana.

**Interacción firma:** el resaltador. Al entrar una frase clave en pantalla, la
tinta se dibuja de izquierda a derecha en 900 ms. Se anima `background-size`,
no el texto, para no forzar reflujo.

Dos decisiones que salieron de verlo fallar: el trazo lleva **bordes
difuminados** (con color plano se leía como un rectángulo pegado al texto) y
va **medido en `em` y colocado bajo**, cruzando el pie de las letras. Alto,
habría obligado a cambiar el color del texto para que siguiera leyéndose, y
durante la animación —con el trazo aún sin dibujar— ese texto habría quedado
invisible. Bajo, el contraste nunca depende del trazo.

**Navegación firma:** el canto de una Biblia con índice de pulgar.

- Al acercar el puntero, las pestañas **se abanican** (cada una se separa un
  poco más que la anterior, como al riflear las hojas con el dedo).
- La pestaña de la sección en pantalla **sale del todo** y se pinta de dorado.
- El **marcapáginas rojo cuelga del canto superior de la ventana** y baja
  exactamente hasta donde vas leyendo.

La pestaña dorada es la que comunica la posición de forma accesible; el listón
es decorativo y va oculto a lectores de pantalla.

**Movimiento ligado al scroll**, con `animation-timeline` — sin JavaScript ni
escuchas de scroll, resuelto en el hilo de composición del navegador:

| Efecto | Dónde |
|---|---|
| Canto dorado que se llena | Borde derecho de la ventana, según lo leído |
| Paralaje | La foto de cada corte se mueve más despacio que la página |
| La portada se asienta | Se aleja y se apaga conforme la dejas atrás |

**Interacciones al puntero** (verificadas midiendo el estilo calculado, no solo
escritas): las fotos **se enderezan y se levantan** al pasar por encima —el
gesto de tomarlas de la mesa—, y los renglones del pasaje **se tiñen** como si
alguien deslizara el resaltador sobre esa línea.

---

## Fotografía

Es el material que sostiene todo: fotografía documental propia, descargada del
Facebook de la iglesia (`scripts/bajar-fotos.mjs`), curada a mano en
`src/data/momentos.ts`.

**Regla de composición:** no hay galería. Las fotos aparecen **dentro del
recorrido**:

- `Corte.astro` — cuatro cortes a sangre que interrumpen la lectura entre
  secciones. Son el pulso de la página.
- Fotos giradas metidas dentro del texto, como las que alguien deja entre las
  páginas.
- Una foto por día de servicio en las fichas de horario.

**Reglas que impone el código y no se pueden saltar** (`Foto.astro` falla la
compilación):

1. Una foto usada a sangre necesita al menos **1.4× el ancho del hueco**. Ya
   pasó: una de 960px puesta a 1440px se veía pixelada.
2. Una foto no puede meterse en un marco cuya proporción se desvíe más de
   **1.7×** de la suya. Ya pasó: una vertical en un marco 4/3 perdía medio
   encuadre por los lados.
3. Toda foto declara `foco`, y las que se recortan fuerte declaran además
   `focoMovil`: en vertical el recorte es mucho más agresivo y el punto de
   mira casi nunca es el mismo.

**Carga.** Cada foto viaja con una miniatura suya de 24 px difuminada,
incrustada en el HTML como `data:` (≈450 bytes cada una, 5 KB en total). Antes
se usaba el color dominante y se veía un rectángulo café que de golpe se
convertía en imagen; la miniatura ya trae la composición, así que la entrada se
lee como que la foto entra en foco.

Y el desvelado **espera a que la imagen haya cargado**. Sin eso, la animación
corría sobre el hueco vacío y lo que se veía desplegarse era el relleno, no la
foto. Si tarda más de 2.5 s se descubre igual: es preferible ver el relleno a
que el hueco se quede indefinidamente en blanco.

El mapa sigue la misma regla: no se pide hasta que el visitante llega a la
sección, mientras tanto el hueco lleva su propio fondo con la dirección, y el
iframe aparece cuando ya cargó.

**Verificación:** `npm run fotos:revisar` abre la página en un navegador real,
mide cuánto se recorta cada imagen arriba, abajo y a los lados, avisa cuando el
recorte superior pasa del 18% (donde quedan las cabezas) y deja una hoja de
contacto con cada foto **tal como se ve**. Los encuadres se juzgan ahí, no en
el archivo original.

---

## Movimiento

- Curva única: `cubic-bezier(0.16, 1, 0.3, 1)`.
- Revelado al entrar en pantalla, 700 ms, con cascada de 90 ms **por grupo de
  hermanos** — cada sección arranca en cero, para que las de abajo no hereden
  el retraso acumulado.
- Los elementos nacen visibles y solo se ocultan si hay JavaScript: sin JS el
  contenido sigue ahí para el lector y para Google.
- Con `prefers-reduced-motion` se apaga todo lo decorativo y los trazos
  aparecen ya dibujados. Nada de contenido queda oculto.

---

## Accesibilidad

`npm run revisar` verifica en tres anchos (390 / 768 / 1440) que no haya scroll
horizontal, que todo destino táctil mida 44×44, que el texto cumpla AA 4.5:1,
que las imágenes lleven `alt` y medidas, y que los encabezados no salten
niveles. **Pasa limpio.**

El texto con degradado recortado no se puede medir automáticamente; el script
lo aparta y lo reporta para revisión a ojo en lugar de darlo por bueno.

---

## Qué no tocar sin pensarlo dos veces

- **Azul marino y blanco** son compromiso de marca.
- Los horarios viven solo en `src/data/servicios.ts` y de ahí salen las
  fichas, el aviso de próximo servicio y el JSON-LD de Google. Editarlos en un
  solo lugar es lo que evita que se desincronicen.
- El contrato de dirección va como comentario HTML al inicio de `<body>` en
  `Layout.astro` y sobrevive al build. Es lo que permite auditar después si lo
  construido corresponde a lo decidido.
