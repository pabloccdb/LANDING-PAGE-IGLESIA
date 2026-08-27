// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Si más adelante se compra un dominio propio, cambiar `site` a ese
// dominio: de esta URL salen las etiquetas canónicas, Open Graph y el
// sitemap.
export default defineConfig({
  site: 'https://ibba-nogales.vercel.app',
  vite: {
    plugins: [tailwindcss()],
  },
});
