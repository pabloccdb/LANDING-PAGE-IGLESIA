# Landing page — Iglesia Bautista Buenos Aires

Sitio de una sola página para IBBA Nogales, Sonora. Construido con Astro 5 y
Tailwind CSS 4. Genera HTML estático: no hay servidor ni base de datos.

El plan completo y las decisiones de diseño están en [PLANEACION.md](PLANEACION.md).

## Arrancar

```bash
npm install
npm run dev        # http://localhost:4321
```

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Genera el sitio en `dist/` |
| `npm run preview` | Sirve `dist/` como en producción |
| `npm run check` | Revisa tipos y plantillas Astro |
| `npm run logo` | Regenera los archivos del logotipo desde el PNG original |
| `npm run redes` | Actualiza las publicaciones de redes (requiere tokens) |
| `npm run revisar` | Auditoría automática de accesibilidad y responsive |

## Editar el contenido

Casi todo se cambia sin tocar componentes:

| Qué | Dónde |
|---|---|
| Horarios de servicio | `src/data/servicios.ts` |
| Dirección, redes, textos fijos | `src/data/sitio.ts` |
| Publicaciones de redes | `src/data/redes.json` |
| Texto de "Nosotros" | `src/components/Nosotros.astro` |
| Colores y tipografía | `src/styles/global.css` |

Los horarios de `servicios.ts` alimentan a la vez las tarjetas, el aviso de
"próximo servicio" y los datos estructurados de Google. Se editan en un solo
lugar y no se desincronizan.

## Logotipo

El archivo original (`AMAMOS A DIOS SERVIMOS A TODOS.png`) es un PNG de 24 bits
sin transparencia: letras blancas sobre fondo blanco separadas únicamente por
un contorno gris fino, como un archivo de corte de vinil. Puesto tal cual sobre
azul se vería como un rectángulo blanco.

`npm run logo` lo reconstruye aplicando la regla par-impar sobre el contorno y
exporta a `public/logo/`:

- `ibba-blanco-{1600,800,400}.png` — uso principal, sobre fondo azul
- `ibba-navy-{1600,800,400}.png` — para fondos claros
- `favicon-180.png`, `og-image.jpg`

Si algún día aparece el vector original (SVG o AI), conviene sustituirlo: sería
más nítido y más ligero que estos PNG reconstruidos.

## Revisión automática

`npm run revisar` levanta Chrome en 390, 768 y 1440 px y verifica que no haya
scroll horizontal, que todo destino táctil mida al menos 44×44, que el texto
cumpla contraste AA 4.5:1, que las imágenes tengan `alt` y dimensiones, y que
la jerarquía de encabezados no salte niveles. Deja capturas en `capturas/`.

Requiere el servidor levantado:

```bash
npm run build && npm run preview   # en una terminal
npm run revisar                    # en otra
```

## Publicaciones de redes sociales

La sección de redes lee `src/data/redes.json`. El contrato es el mismo tanto si
el archivo se llena a mano como si lo llena la API:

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

Cuando faltan `fecha` y `miniatura`, la tarjeta cae a su estado "visítanos" con
el enlace al perfil. Nunca queda una tarjeta vacía.

### Etapa A (actual)

Tarjetas con enlace a cada perfil, más el muro de Facebook embebido, que se
carga solo cuando el usuario llega hasta esa sección. No requiere credenciales.

### Etapa B — automatización

`npm run redes` consulta las APIs y reescribe `redes.json`. Variables de
entorno:

| Variable | Para qué | Cómo se obtiene |
|---|---|---|
| `META_TOKEN` | Instagram y Facebook | App en developers.facebook.com, token de larga duración |
| `IG_USER_ID` | Instagram | ID de la cuenta Business vinculada a la Página |
| `FB_PAGE_ID` | Facebook | ID de la Página |
| `TIKTOK_TOKEN` | TikTok | Display API, requiere aprobación de la app |

La red que no tenga credenciales conserva lo que ya había: una API caída no
vacía la sección.

**Requisitos previos:** la cuenta de Instagram debe ser Business o Creator y
estar vinculada a la Página de Facebook. La Instagram Basic Display API fue
descontinuada; se usa Instagram Graph API.

**Mantenimiento — importante:** los tokens de Meta caducan cada 60 días. Hay
que programar su renovación y una alerta si falla. Sin eso, la sección se
congela en silencio a los dos meses. El script sale con código de error si
ninguna red responde, para que el cron lo reporte.

## Publicar

Preparado para Netlify (`netlify.toml`). Conectar el repositorio y listo: el
comando de build y la carpeta de publicación ya están configurados, igual que
las cabeceras de caché.

Antes de publicar, cambiar `site` en `astro.config.mjs` al dominio definitivo:
de ahí salen la URL canónica, Open Graph y los datos estructurados.
