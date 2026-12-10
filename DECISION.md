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

## 4. Publisher logos: found at build time, served from our site (2026-12-10)

**Decision:** we find each entry's logo at build time, make it a small 96x96 WebP with `sharp` (0.35.6, checked on npm, the image tool Astro uses), and serve it from `/logos/`. No hot-linking to other sites.

**Order:** `logo` in the data (set by hand), then the GitHub owner avatar, then the Hugging Face org or user avatar (public API `https://huggingface.co/api/organizations/<name>/overview`, then `/api/users/<name>/overview`, field `avatarUrl`, tested with curl), then the site's own icon. No logo: the page shows the type icon.

**Checks:** GitHub default avatars (identicons), blank images, tiny icons (under 32px) and wide word marks are skipped. We never use the GitHub or Hugging Face site icon, because it is the platform's logo, not the publisher's.

**Cache:** `.cache/logos/` (not in git, kept in CI with `actions/cache`). A logo is fetched again after 30 days; a failed one after 7 days. A failed logo never stops the build. All code is in `src/lib/logos.js`.

**Fair use:** logos only identify the resource. The footer says so and tells owners how to ask for removal.

## 5. Browse by visitor, industry, task, company and tool (2026-12-10)

**Decision (founder):** the site serves 4 audiences equally. The home page shows 4 doors named by need (`/for/<audience>/`).
One shared list is behind every view: industry, task, "works with" tool and company pages. All of it is in `src/lib/catalog.js`.

**Rules:**
- A group with 0 entries gets no page, no link and no sitemap line.
- New entry fields may be missing. Then a door uses the entry types that fit the audience, and a company is found by the publisher name.
- A company page exists when the company has an entry or an Agent-Ready scan result.
- "How to add it" steps on a tool page come only from official docs we read (date in `src/lib/tools.js`). If we did not check a tool, the page shows only a link to its docs.
- Directory search also matches company names, industry and task labels (Arabic and English) and a small synonyms list.
