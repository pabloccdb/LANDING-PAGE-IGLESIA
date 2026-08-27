# Plan: adaptar la fluidez de las referencias

Referencias que pediste, en orden de prioridad:

1. [personaal.studio/recent](https://personaal.studio/recent)
2. [subscrr.app](https://subscrr.app)
3. [cocoonblanket.com](https://www.cocoonblanket.com)

No es opinión: las inspeccioné en un navegador real y saqué qué usan.

| Sitio | Librerías | Clase en `<html>` |
|---|---|---|
| personaal.studio | **lenis** + framer-motion | `lenis lenis-smooth` |
| subscrr.app | **lenis** + gsap + ScrollTrigger | `gsap-ready` |
| cocoonblanket.com | **lenis** | `lenis` |

**Las tres usan Lenis.** Ese es el hallazgo que importa.

---

## Por qué nuestra página se siente torpe

El scroll nativo del navegador avanza **a saltos**: una muesca de la rueda del
ratón brinca unos 100px de golpe. Todo lo que va ligado al scroll —el paralaje,
la tapa abriéndose, las secciones acostándose— se mueve escalonado, no continuo.

Lenis interpola ese salto: en vez de ir de 0 a 100 de un tirón, recorre esos
100px a lo largo de varios fotogramas. Todo lo demás se vuelve mantequilla sin
tocar una línea de las animaciones.

Es una librería de ~3KB comprimidos.

---

## Lo que se toma y lo que no

### Se toma completo: el oficio

| Técnica | De dónde | Qué hace aquí |
|---|---|---|
| **Lenis** | Las tres | El scroll deja de ir a saltos |
| `cubic-bezier(0.16, 1, 0.3, 1)` | subscrr | Ya la uso. Confirmado que es la buena |
| `cubic-bezier(0.34, 1.56, 0.64, 1)` | subscrr | Micro-rebote en botones y fichas |
| `will-change: transform, opacity, filter` | subscrr | Ya lo aplico donde animo |
| `mix-blend-mode: multiply` | subscrr | Sombras que se integran con el papel |
| Máscaras animadas | cocoon | Ya lo uso en el resaltador |
| `position: sticky` como estructura | personaal | Ya es la base del cambio de página |
| Blur al salir de foco | subscrr | Lo que se va se desenfoca un punto |

### Estructura: se adopta el patrón, no la copia

De subscrr vale la pena el **objeto protagonista que acompaña el scroll**: su
teléfono se queda fijo mientras el texto avanza al lado. Nuestro equivalente
natural es la fotografía, que ya se queda clavada mientras la sección se
acuesta encima. Ya lo tenemos; falta que se sienta.

También su **barra flotante en píldora** con fondo translúcido, que aquí se
traduce al índice de pulgar que ya existe.

### No se toma: la identidad

- **Su tipografía.** PP Neue Montreal es de licencia de pago; usarla sin
  comprarla no es una opción.
- **Su paleta.** Crema con naranja es de una app de finanzas personales.
  Encima del mundo de la Biblia anotada rompería lo que ya elegiste, y una
  iglesia con estética de startup se lee falsa.
- **Su composición exacta.** Su hero es un teléfono en escorzo con lista de
  suscripciones. No hay traducción honesta de eso a una iglesia.

---

## Fases

### Fase 1 — Lenis (el 80% del efecto)

- Instalar y conectar. Ya está instalado (`lenis@1.3.26`).
- El motor de scroll propio pasa a leer desde el bucle de Lenis, para que
  ambos vayan en el mismo fotograma en vez de competir.
- **Desactivado con `prefers-reduced-motion`**: interpolar el scroll a quien
  pidió menos movimiento es exactamente lo contrario de lo que pidió.
- **En móvil no se toca el táctil.** Lenis por defecto respeta el impulso
  nativo del dedo, que es el que la gente espera. Forzarlo se siente pegajoso.
- Cuidado con los anclajes del índice: hay que enrutarlos por Lenis o dejan
  de funcionar.

### Fase 2 — Curvas y micro-rebote

- Añadir `--ease-rebote: cubic-bezier(0.34, 1.56, 0.64, 1)` como token.
- Aplicarlo donde hay respuesta a un gesto: botones, fichas de redes, las
  fotos que se enderezan al pasar el puntero, las pestañas del índice.
- Reservar la curva suave que ya existe para lo que va ligado al scroll.

### Fase 3 — Profundidad al salir de foco

- Lo que se va se desenfoca un punto y pierde saturación, en vez de solo
  moverse. Es lo que hace que en subscrr el scroll se sienta con capas.
- Aplicar a la portada al salir (ya se aleja y se apaga; falta el desenfoque)
  y a la fotografía que queda debajo mientras la sección se acuesta encima.

### Fase 4 — Escalonado

- Las fichas de horario y las de redes entran con un desfase corto entre
  hermanas, no todas de golpe. Ya existe la mecánica; falta aplicarla.

---

## Riesgos, dichos por delante

- **Lenis secuestra el scroll.** Si algo sale mal, se nota en todo el sitio.
  Va en su propio commit para poder revertirlo solo.
- **Rueda del ratón en escritorio**: hay gente a la que el scroll interpolado
  le molesta. Se respeta `prefers-reduced-motion`, que es el ajuste que esa
  gente suele tener puesto.
- **Anclajes**: es lo que más se rompe al meter Lenis. Hay que probar las
  cuatro pestañas del índice después.
- **Peso**: ~3KB comprimidos. Despreciable al lado de las fotografías.

---

## Lo que NO va en este plan

La hoja de guarda con la dedicatoria manuscrita, que ya está a medio
construir. Es un trabajo distinto y va en su propio commit.
