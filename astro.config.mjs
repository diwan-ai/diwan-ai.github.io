// Astro config for the Diwan website.
// Arabic is the main language at "/". English lives at "/en/".
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { getEntries } from './src/lib/data.js';
import { syncLogos } from './src/lib/logos.js';

// Fetch the publisher logos before the pages are built (see src/lib/logos.js). Never fails the build.
const logos = {
  name: 'diwan-logos',
  hooks: {
    'astro:config:setup': async ({ command, logger }) => {
      if (command !== 'build' && command !== 'dev') return;
      try {
        await syncLogos(await getEntries(), logger);
      } catch (err) {
        logger.warn(`logos skipped: ${err.message}`);
      }
    },
  },
};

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
    logos,
    sitemap({
      i18n: { defaultLocale: 'ar', locales: { ar: 'ar', en: 'en' } },
      // Do not list the 404 page or the generated share images.
      filter: (page) => !page.includes('/404') && !page.includes('/og/'),
    }),
  ],
});
