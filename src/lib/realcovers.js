// Real cover images: the share image (og:image) of each item's own page, used AS IS (no text on top).
//
// For every event, news item and community with a `url` (and `source_url` when it is different),
// we read the page at build time and take, in this order: og:image, twitter:image, <link rel="image_src">.
// The image must be big enough (600x300 at least), wide (aspect 1.3 to 2.2), not blank, and not a site logo.
// GitHub and Hugging Face auto cards are fine (they are the item's own share image).
// When there is no good image, the generated cover (covers.js) stays.
//
// Files:
//   .cache/realcovers/<id>.webp and <id>.jpg   card size (640x360) and share size (1200x630), the cache
//   .cache/realcovers/manifest.json            where each image came from and when
//   public/covers/real/<id>.webp|.jpg          the copies the site serves (same for both languages)
// A found image is fetched again after 30 days, a failure after 7 days. Rate limits, server errors
// and timeouts are tried again on the next build. A failure never stops the build.
// src/lib/realcovers-block.json: item ids whose image we checked by eye and found wrong ({ "<id>": "why" }).
import { mkdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getFeed } from './updates.js';

const CACHE = join(process.cwd(), '.cache/realcovers');
const PUBLIC = join(process.cwd(), 'public/covers/real');
const MANIFEST = join(CACHE, 'manifest.json');
const BLOCK_FILE = join(process.cwd(), 'src/lib/realcovers-block.json');
const UA = 'Mozilla/5.0 (compatible; DiwanSiteBuild/0.1; +https://github.com/diwan-ai)';
const DAY = 86400000;
const FRESH_DAYS = 30;
const RETRY_FAILED_DAYS = 7;
const MAX_REQUESTS = 3; // per item
const MAX_BYTES = 15 * 1024 * 1024;
const VERSION = 'r1'; // change it to fetch every image again

const CARD = { w: 640, h: 360 };
const SHARE = { w: 1200, h: 630 };

const block = () => {
  try { return JSON.parse(readFileSync(BLOCK_FILE, 'utf8')); } catch { return {}; }
};

/** The items that may have a real cover: { id, kind, pages: [url, source_url?] }. */
async function items() {
  const feed = await getFeed();
  const pages = (x) => [...new Set([x.url, x.source_url].filter((u) => /^https?:\/\//.test(u || '')))];
  return [
    ...feed.events.map((e) => ({ id: e.id, kind: 'event', pages: pages(e) })),
    ...feed.news.map((n) => ({ id: n.id, kind: 'news', pages: pages(n) })),
    ...feed.communities.map((c) => ({ id: c.id, kind: 'community', pages: pages({ url: c.url }) })),
  ].filter((x) => x.pages.length);
}

/** Find, check and save the real cover of every item. Safe: never throws. */
export async function syncRealCovers(log = console) {
  try {
    const started = Date.now();
    await mkdir(CACHE, { recursive: true });
    await rm(PUBLIC, { recursive: true, force: true });
    await mkdir(PUBLIC, { recursive: true });
    const old = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, 'utf8')) : {};
    const blocked = block();
    const list = await items();
    const next = {};
    const queue = [...list];
    let fetched = 0;
    // A few items at a time, to stay polite.
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let it = queue.shift(); it; it = queue.shift()) {
        if (next[it.id]) { log.warn?.(`[realcovers] same id twice: ${it.id}`); continue; }
        const r = await syncOne(it, old[it.id], blocked[it.id], log);
        if (r.fresh) fetched++;
        delete r.fresh;
        next[it.id] = { kind: it.kind, ...r };
      }
    }));
    await writeFile(MANIFEST, JSON.stringify(next, null, 2) + '\n');
    for (const [id, m] of Object.entries(next)) {
      if (!m.ok) continue;
      await copyFile(join(CACHE, `${id}.webp`), join(PUBLIC, `${id}.webp`));
      await copyFile(join(CACHE, `${id}.jpg`), join(PUBLIC, `${id}.jpg`));
    }
    manifestCache = next;
    const n = (kind, ok) => Object.values(next).filter((m) => m.kind === kind && !!m.ok === ok).length;
    log.info?.(`real covers: events ${n('event', true)}/${n('event', true) + n('event', false)}, news ${n('news', true)}/${n('news', true) + n('news', false)}, communities ${n('community', true)}/${n('community', true) + n('community', false)} (${fetched} checked online) in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  } catch (err) {
    log.warn?.(`[realcovers] skipped: ${err.message}`);
  }
}

async function syncOne(it, old, blockedWhy, log) {
  const key = [VERSION, ...it.pages].join('|');
  const now = Date.now();
  const done = (fields) => ({ key, fetched: new Date(now).toISOString().slice(0, 10), ...fields });
  if (blockedWhy) return done({ ok: false, reason: `blocked: ${blockedWhy}` });
  if (old && old.key === key && !String(old.reason || '').startsWith('blocked')) {
    const age = now - Date.parse(old.fetched);
    const filesOk = !old.ok || (existsSync(join(CACHE, `${it.id}.webp`)) && existsSync(join(CACHE, `${it.id}.jpg`)));
    if (filesOk && !old.retry && age < (old.ok ? FRESH_DAYS : RETRY_FAILED_DAYS) * DAY) return old;
  }
  const budget = { left: MAX_REQUESTS };
  const errors = [];
  try {
    for (const page of it.pages) {
      if (budget.left <= 1) break; // a page and its image need two requests
      let found;
      try {
        found = await findImages(page, budget);
      } catch (err) {
        errors.push(err.message);
        continue;
      }
      for (const img of found.images) {
        if (budget.left <= 0) break;
        try {
          const buf = await bytes(await get(img.url, budget, 'image/*'));
          await save(it.id, buf, img.url);
          return { ...done({ ok: true, source: img.source, from: img.url, page: found.page, domain: domainOf(found.page) }), fresh: true };
        } catch (err) {
          errors.push(err.message);
        }
      }
    }
    const retry = errors.some((m) => /HTTP (403|429|5\d\d)|timeout|abort/i.test(m));
    return { ...done({ ok: false, reason: errors.join('; ') || 'no share image', ...(retry ? { retry: true } : {}) }), fresh: true };
  } catch (err) {
    log.warn?.(`[realcovers] ${it.id}: ${err.message}`);
    return { ...done({ ok: false, reason: err.message, retry: true }), fresh: true };
  }
}

// ---------- Fetching ----------

async function get(url, budget, accept) {
  if (budget.left <= 0) throw new Error('request limit reached');
  budget.left -= 1;
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept, 'Accept-Language': 'en,ar;q=0.8' }, redirect: 'follow', signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}

async function bytes(res) {
  const len = Number(res.headers.get('content-length') || 0);
  if (len > MAX_BYTES) throw new Error(`image too large (${len} bytes)`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > MAX_BYTES) throw new Error(`image too large (${buf.length} bytes)`);
  return buf;
}

export const domainOf = (url) => new URL(url).hostname.replace(/^www\./, '');

/** Read a page and list its share images, best first: og:image, twitter:image, link rel=image_src. */
async function findImages(pageUrl, budget) {
  const res = await get(pageUrl, budget, 'text/html,application/xhtml+xml');
  const type = res.headers.get('content-type') || '';
  if (!/html|xml/i.test(type)) throw new Error(`not a web page (${type || 'no type'}) at ${pageUrl}`);
  const page = res.url || pageUrl;
  const html = (await res.text()).slice(0, 600000);
  const images = parseShareImages(html, page);
  if (!images.length) throw new Error(`no share image on ${page}`);
  return { page, images };
}

const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&#x2F;/gi, '/').replace(/&#47;/g, '/').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();

export function parseShareImages(html, base) {
  const attrOf = (tag, name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(2).find((x) => x !== undefined);
  const og = [];
  const tw = [];
  const link = [];
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const name = (attrOf(tag, 'property') || attrOf(tag, 'name') || '').toLowerCase();
    const content = attrOf(tag, 'content');
    if (!content) continue;
    if (['og:image', 'og:image:url', 'og:image:secure_url'].includes(name)) og.push(content);
    else if (['twitter:image', 'twitter:image:src'].includes(name)) tw.push(content);
  }
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    if ((attrOf(tag, 'rel') || '').toLowerCase().split(/\s+/).includes('image_src')) link.push(attrOf(tag, 'href') || '');
  }
  const out = [];
  const seen = new Set();
  for (const [source, list] of [['og', og], ['twitter', tw], ['image_src', link]]) {
    for (const raw of list) {
      if (!raw || raw.startsWith('data:')) continue;
      let url;
      try { url = new URL(unescape(raw), base).href; } catch { continue; }
      if (!/^https?:/.test(url) || seen.has(url)) continue;
      seen.add(url);
      out.push({ source, url });
    }
  }
  return out;
}

// ---------- Checking and saving ----------

let sharpLib;
const sharp = async (input, opts) => (sharpLib ??= (await import('sharp')).default)(input, opts);

/** Check an image and write the card and share sizes. Throws when the image is not a good cover. */
async function save(id, buf, from) {
  const img = await sharp(buf, { density: 150, failOn: 'none' });
  const meta = await img.metadata();
  const w = meta.width || 0;
  const h = meta.pageHeight || meta.height || 0;
  if (w < 600 || h < 300) throw new Error(`image too small (${w}x${h}) at ${from}`);
  const aspect = w / h;
  if (aspect < 1.3 || aspect > 2.2) throw new Error(`image not wide (${w}x${h}) at ${from}`);
  // A site logo or icon: the URL says so and the image is near square.
  if (/favicon|logo|icon/i.test(new URL(from).pathname) && aspect < 1.4) throw new Error(`looks like a logo at ${from}`);
  const flat = img.clone().flatten({ background: '#ffffff' });
  const { channels } = await flat.clone().stats();
  if (channels.slice(0, 3).every((c) => c.stdev < 6)) throw new Error(`blank image at ${from}`);
  await flat.clone().resize(CARD.w, CARD.h, { fit: 'cover', position: 'centre' }).webp({ quality: 80 }).toFile(join(CACHE, `${id}.webp`));
  await flat.clone().resize(SHARE.w, SHARE.h, { fit: 'cover', position: 'centre' }).jpeg({ quality: 84, progressive: true, mozjpeg: true }).toFile(join(CACHE, `${id}.jpg`));
}

// ---------- Reading the result in pages ----------

let manifestCache;
function manifest() {
  if (!manifestCache) {
    try { manifestCache = JSON.parse(readFileSync(MANIFEST, 'utf8')); } catch { manifestCache = {}; }
  }
  return manifestCache;
}

/** The real cover of an item: { src, share, page, domain } or null. */
export function realCoverOf(id) {
  const m = manifest()[id];
  if (!m?.ok || !existsSync(join(PUBLIC, `${id}.webp`))) return null;
  return { src: `/covers/real/${id}.webp`, share: `/covers/real/${id}.jpg`, page: m.page, domain: m.domain };
}
