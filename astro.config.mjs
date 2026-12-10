// Astro config for the Diwan website.
// Arabic is the main language at "/". English lives at "/en/".
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { getEntries, getCountries } from './src/lib/data.js';
import { syncLogos, companyLogoEntry } from './src/lib/logos.js';
import { getCatalog } from './src/lib/catalog.js';
import { getFeed } from './src/lib/updates.js';
import { syncCovers } from './src/lib/covers.js';
import { syncRealCovers } from './src/lib/realcovers.js';

// Fetch the publisher logos before the pages are built (see src/lib/logos.js). Never fails the build.
const logos = {
  name: 'diwan-logos',
  hooks: {
    'astro:config:setup': async ({ command, logger }) => {
      if (command !== 'build' && command !== 'dev') return;
      try {
        // Entry logos and company logos in one run (the run replaces public/logos/).
        const { companies } = await getCatalog();
        const extra = companies.map(companyLogoEntry).filter(Boolean);
        await syncLogos([...(await getEntries()), ...extra], logger);
      } catch (err) {
        logger.warn(`logos skipped: ${err.message}`);
      }
      // Cover images for updates (needs the logos). Cached in .cache/covers; never fails the build.
      await syncCovers(logger);
      // Real covers: each item's own share image (after syncCovers, which clears public/covers/). Never fails the build.
      await syncRealCovers(logger);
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
      filter: (page) => !page.includes('/404') && !page.includes('/og/') && !/\/google[0-9a-f]+\.html/.test(page),
      // lastmod from the data: an entry page uses its own last_checked date, every other page the newest date.
      serialize: async (item) => {
        const { entries, scan } = await getCatalog();
        const feed = await getFeed();
        const m = item.url.match(/\/entry\/([^/]+)\/$/);
        const e = m && entries.find((x) => x.id === m[1]);
        // Update pages use their own date: a news item its checked date, an event its checked date.
        const n = item.url.match(/\/updates\/([^/]+)\/$/);
        const news = n && feed.news.find((x) => x.id === n[1]);
        const v = item.url.match(/\/events\/([^/]+)\/$/);
        const ev = v && feed.events.find((x) => x.id === v[1]);
        // Country pages use the day their sources were checked.
        const cm = item.url.match(/\/country\/(?:([a-z]{2})\/)?$/);
        const countries = cm ? await getCountries() : [];
        const country = cm && (cm[1] ? countries.find((x) => x.id === cm[1]) : null);
        const countryHub = cm && !cm[1] ? countries.map((x) => x.sources_checked).filter(Boolean).sort().at(-1) : '';
        const newest = [scan?.date || '', feed.newest, ...entries.map((x) => x.last_checked)].filter(Boolean).sort().at(-1);
        const d = e ? e.last_checked : news ? news.checked || news.date : ev ? ev.checked : country ? country.sources_checked : countryHub || newest;
        if (d) item.lastmod = new Date(`${String(d).slice(0, 10)}T00:00:00Z`).toISOString();
        return item;
      },
    }),
  ],
});
