// Astro config for the Diwan website.
// Arabic is the main language at "/". English lives at "/en/".
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://diwan-ai.github.io',
  output: 'static',
  trailingSlash: 'always',
  i18n: {
    defaultLocale: 'ar',
    locales: ['ar', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'ar', locales: { ar: 'ar', en: 'en' } },
      // Do not list the 404 page or the generated share images.
      filter: (page) => !page.includes('/404') && !page.includes('/og/'),
    }),
  ],
});
