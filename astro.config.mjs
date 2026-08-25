// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Cambiar `site` al dominio definitivo antes de publicar: de esta URL salen
// las etiquetas canónicas, Open Graph y el sitemap.
export default defineConfig({
  site: 'https://ibbanogales.org',
  vite: {
    plugins: [tailwindcss()],
  },
});
