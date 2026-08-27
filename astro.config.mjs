// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// De esta URL salen las etiquetas canónicas, Open Graph y el sitemap.
export default defineConfig({
  site: 'https://ibba-nogales.com',
  vite: {
    plugins: [tailwindcss()],
  },
});
