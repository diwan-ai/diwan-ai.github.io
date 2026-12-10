# Decisions

## 1. Astro for the static site (2026-12-10)

**Decision:** build the site with Astro (7.4.14) and `@astrojs/sitemap` (3.7.7). Output is plain static HTML.

**Who decided:** the founder chose Astro on 2026-12-10.

**Options we looked at:**

| Option | Good | Not so good |
|---|---|---|
| Astro | Widely used. Sitemap and i18n (two languages) built in. Plain static HTML, no client JavaScript by default. Pages are easy to read and change. | One more dependency to keep up to date. |
| A plain Node script that writes HTML | No framework. | We would build and keep our own templates, sitemap, asset hashing and dev server. |

**Why Astro:** it gives us the boring parts (sitemap, i18n routes, hashed assets, dev server) for free, and it still ships plain HTML.

## 2. Small helper packages

All checked on the npm registry on 2026-12-10.

| Package | Version | Why |
|---|---|---|
| `@fontsource/ibm-plex-sans-arabic` | 5.3.1 | Self-hosted IBM Plex Sans Arabic. We load only the Arabic and Latin subsets, weights 400 and 700. |
| `marked` | 18.4.1 | Turns the repo markdown texts (manifesto, README, METHOD, ...) into HTML at build time. Very widely used. |
| `satori` | 0.64.3 (about 8.6M downloads a week) | Draws the share image (Open Graph) of each entry page at build time. |
| `@resvg/resvg-js` | 2.6.2 (about 9.4M downloads a week) | Turns the satori SVG into PNG. |

Satori test: Arabic letters join correctly with the IBM Plex Sans Arabic font, and RTL word order is right.
Two satori limits we work around: padding on a fixed-size root is added outside it, so the inner box is placed by hand;
the font files must be `.woff` (not `.woff2`).

## 3. Data is read at build time, in one module

`src/lib/data.js` reads the sibling repos (`../diwan`, `../agent-ready-index`, `../.github`) when they exist, and GitHub raw files when not (CI).
`DIWAN_REMOTE=1` forces GitHub. The site never hardcodes entry counts. If there is no Agent-Ready Index scan yet, the page says so and shows no score.
