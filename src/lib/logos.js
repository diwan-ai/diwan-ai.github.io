// Publisher logos: found, downloaded and made small at build time, then served from our own site.
//
// How we pick a logo (first match wins):
//   1. entry.logo (set by hand in the data)
//   2. GitHub owner avatar (from entry.repo, or a github.com URL)
//   3. Hugging Face org or user avatar (huggingface.co URL)
//   4. The site's own icon (<link rel="icon"> or /favicon.ico)
//   5. Nothing -> no logo; the page shows the type icon.
//
// Files:
//   .cache/logos/<id>.webp and <id>.png   small 96x96 copies (the cache, kept between builds)
//   .cache/logos/manifest.json            where each logo came from and when
//   public/logos/<id>.webp                the copy the site serves (made from the cache)
// A logo older than 30 days is fetched again. A failed logo is tried again after 7 days.
// A failed logo never stops the build.
import { mkdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CACHE = join(process.cwd(), '.cache/logos');
const PUBLIC = join(process.cwd(), 'public/logos');
const MANIFEST = join(CACHE, 'manifest.json');
const UA = 'DiwanSiteBuild/0.1 (+https://github.com/diwan-ai)';
const SIZE = 96; // 2x of the 48px the pages show at most
const MIN_SOURCE = 32; // smaller source images look blurry, so we skip them
const DAY = 86400000;
const FRESH_DAYS = 30;
const RETRY_FAILED_DAYS = 7;
const MAX_REQUESTS = 3; // per entry

// Logos we checked by eye and found wrong (a default avatar, a platform icon, a blank image).
// These entries show the type icon until someone sets `logo` by hand in the data.
export const DROP = {};

// 'v2': only organisation avatars (no personal photos). 'v3': icon-service fallback. Changing it refreshes the cache.
const sourceKey = (e) => ['v3', e.logo || '', e.repo || '', e.url].join('|');

/** Find, download and resize the logo of every entry. Safe: never throws. */
export async function syncLogos(entries, log = console) {
  try {
    await mkdir(CACHE, { recursive: true });
    await rm(PUBLIC, { recursive: true, force: true });
    await mkdir(PUBLIC, { recursive: true });
    const manifest = existsSync(MANIFEST) ? JSON.parse(await readFile(MANIFEST, 'utf8')) : {};
    const next = {};
    const queue = [...entries];
    // A few entries at a time, to stay polite.
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let e = queue.shift(); e; e = queue.shift()) {
        next[e.id] = await syncOne(e, manifest[e.id], log);
      }
    }));
    await writeFile(MANIFEST, JSON.stringify(next, null, 2) + '\n');
    for (const [id, m] of Object.entries(next)) {
      if (m.ok) await copyFile(join(CACHE, `${id}.webp`), join(PUBLIC, `${id}.webp`));
    }
    const count = (s) => Object.values(next).filter((m) => (s === 'none' ? !m.ok : m.ok && m.source === s)).length;
    log.info?.(`${count('manual')} manual, ${count('github')} github, ${count('hf')} hf, ${count('favicon')} favicon, ${count('none')} none`);
    manifestCache = next;
  } catch (err) {
    log.warn?.(`[logos] skipped: ${err.message}`);
  }
}

async function syncOne(e, old, log) {
  const key = sourceKey(e);
  const now = Date.now();
  if (old && old.key === key) {
    const age = now - Date.parse(old.fetched);
    const filesOk = !old.ok || existsSync(join(CACHE, `${e.id}.webp`));
    // A failure from a rate limit or a server error (old.retry) is tried again on the next build.
    if (filesOk && !old.retry && age < (old.ok ? FRESH_DAYS : RETRY_FAILED_DAYS) * DAY) return old;
  }
  const done = (fields) => ({ key, fetched: new Date(now).toISOString().slice(0, 10), ...fields });
  if (DROP[e.id] && !e.logo) return done({ ok: false, source: 'none', reason: `dropped: ${DROP[e.id]}` });
  const budget = { left: MAX_REQUESTS };
  try {
    const found = await findLogo(e, budget);
    if (!found) return done({ ok: false, source: 'none', reason: 'no logo found' });
    await saveImage(e.id, found.buf);
    return done({ ok: true, source: found.source, from: found.from });
  } catch (err) {
    log.warn?.(`[logos] ${e.id}: ${err.message}`);
    // Rate limits (403/429), server errors and timeouts are not real answers: try again next build.
    const retry = /HTTP (403|429|5\d\d)|timeout|abort|request limit/i.test(err.message);
    return done({ ok: false, source: 'none', reason: err.message, ...(retry ? { retry: true } : {}) });
  }
}

// ---------- Finding the logo ----------

async function get(url, budget, accept = 'image/*') {
  if (budget.left <= 0) throw new Error('request limit reached');
  budget.left -= 1;
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept }, redirect: 'follow', signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res;
}

const bytes = async (res) => Buffer.from(await res.arrayBuffer());

/** The GitHub owner of the entry: from `repo`, or from a github.com URL. */
function githubOwner(e) {
  if (e.repo) return e.repo.split('/')[0];
  const u = new URL(e.url);
  if (u.hostname === 'github.com') return u.pathname.split('/').filter(Boolean)[0] || null;
  return null;
}

/** The Hugging Face org or user of a huggingface.co URL. */
function hfOwner(e) {
  const u = new URL(e.url);
  if (u.hostname !== 'huggingface.co') return null;
  const parts = u.pathname.split('/').filter(Boolean);
  if (['datasets', 'spaces', 'models', 'blog'].includes(parts[0])) return parts.length > 2 ? parts[1] : null;
  return parts[0] || null;
}

async function findLogo(e, budget) {
  if (e.logo) {
    return { source: 'manual', from: e.logo, buf: await bytes(await get(e.logo, budget)) };
  }
  const gh = githubOwner(e);
  if (gh) {
    // Use the avatar only when the owner is an organisation. A personal account shows a person's
    // photo, which is not a logo; those entries get the type icon instead.
    const headers = { 'User-Agent': UA, Accept: 'application/vnd.github+json' };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    budget.left -= 1;
    const who = await fetch(`https://api.github.com/users/${gh}`, { headers, signal: AbortSignal.timeout(8000) });
    if (!who.ok) throw new Error(`HTTP ${who.status} for GitHub user ${gh}`);
    if ((await who.json()).type !== 'Organization') return null;
    const from = `https://github.com/${gh}.png?size=128`;
    const buf = await bytes(await get(from, budget));
    if (await isIdenticon(buf)) return null; // GitHub's default avatar says nothing about the owner
    return { source: 'github', from, buf };
  }
  const hf = hfOwner(e);
  if (hf) {
    // The public API has one route for organisations and one for users. Avatar paths may be relative.
    for (const kind of ['organizations']) { // organisations only: user avatars are personal photos
      try {
        const res = await get(`https://huggingface.co/api/${kind}/${hf}/overview`, budget, 'application/json');
        const { avatarUrl } = await res.json();
        if (!avatarUrl) continue;
        const from = new URL(avatarUrl, 'https://huggingface.co').href;
        return { source: 'hf', from, buf: await bytes(await get(from, budget)) };
      } catch (err) {
        if (budget.left <= 0) throw err;
      }
    }
    return null; // never fall back to the Hugging Face site icon: it is not the publisher's logo
  }
  if (new URL(e.url).hostname === 'huggingface.co') return null;
  return (await findFavicon(e.url, budget)) || (await iconService(e.url, budget));
}

/**
 * Many company sites block robots, so we cannot read their icon. Then ask public icon services
 * for the site's own icon (it is still the company's icon). Too small or default icons are refused by toSquare.
 */
async function iconService(pageUrl, budget) {
  const host = new URL(pageUrl).hostname;
  for (const from of [
    `https://www.google.com/s2/favicons?domain=${host}&sz=128`,
    `https://icons.duckduckgo.com/ip3/${host}.ico`,
  ]) {
    if (budget.left <= 0) break;
    try {
      const buf = await bytes(await get(from, budget));
      await toSquare(buf);
      return { source: 'favicon', from, buf };
    } catch {
      // try the next one
    }
  }
  return null;
}

/** The best icon a page links to, else /favicon.ico. Prefers SVG, then the largest size. */
async function findFavicon(pageUrl, budget) {
  let icons = [];
  let base = pageUrl;
  try {
    const res = await get(pageUrl, budget, 'text/html');
    base = res.url || pageUrl;
    icons = parseIcons(await res.text(), base);
  } catch {
    // no page: try /favicon.ico below
  }
  const tries = [...icons.map((i) => i.href), new URL('/favicon.ico', base).href];
  for (const from of [...new Set(tries)]) {
    if (budget.left <= 0) break;
    try {
      const buf = await bytes(await get(from, budget));
      await toSquare(buf); // check that we can read it and that it is big enough
      return { source: 'favicon', from, buf };
    } catch {
      // try the next one
    }
  }
  return null;
}

function parseIcons(html, base) {
  const out = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    const attr = (name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(2).find((x) => x !== undefined);
    const rel = (attr('rel') || '').toLowerCase().split(/\s+/);
    if (!rel.includes('icon') && !rel.includes('apple-touch-icon')) continue;
    const href = attr('href');
    if (!href || href.startsWith('data:')) continue;
    let url;
    try { url = new URL(href, base).href; } catch { continue; }
    const type = (attr('type') || '').toLowerCase();
    const svg = type.includes('svg') || /\.svg(\?|$)/i.test(url);
    const sizes = (attr('sizes') || '').match(/(\d+)x\d+/);
    const size = svg ? 1000 : sizes ? Number(sizes[1]) : rel.includes('apple-touch-icon') ? 180 : 32;
    out.push({ href: url, size });
  }
  return out.sort((a, b) => b.size - a.size);
}

/**
 * GitHub gives accounts without a picture an "identicon": a 5x5 pattern of one colour on a light grey (#f0f0f0).
 * We spot it by its colours: only two, and one of them is that grey.
 */
async function isIdenticon(buf) {
  const { data, info } = await (await sharp(buf)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const colours = new Map();
  for (let i = 0; i < data.length; i += info.channels) {
    const c = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    colours.set(c, (colours.get(c) || 0) + 1);
  }
  const main = [...colours.entries()].filter(([, n]) => n > data.length / info.channels / 100);
  return main.length <= 2 && colours.has(0xf0f0f0);
}

// ---------- Making a small square image ----------

let sharpLib;
async function sharp(input, opts) {
  sharpLib ??= (await import('sharp')).default;
  return sharpLib(input, opts);
}

/** Read any image (PNG, JPEG, WebP, GIF, SVG or ICO) and return a 96x96 sharp pipeline. */
async function toSquare(buf) {
  const ico = readIco(buf);
  const img = ico ? await sharp(ico.data, ico.raw ? { raw: ico.raw } : undefined) : await sharp(buf, { density: 300 });
  const meta = await img.metadata();
  const w = ico?.raw?.width ?? meta.width;
  const h = ico?.raw?.height ?? meta.height;
  if (meta.format !== 'svg' && Math.min(w, h) < MIN_SOURCE) throw new Error(`image too small (${w}x${h})`);
  // A wide word mark would be tiny in a small square box, so we skip it.
  if (Math.max(w, h) > 2 * Math.min(w, h)) throw new Error(`image not square enough (${w}x${h})`);
  const square = img.resize(SIZE, SIZE, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } }).ensureAlpha();
  // A blank image is not a logo. We look at it on white, as the pages show it.
  const { channels } = await square.clone().flatten({ background: '#ffffff' }).stats();
  if (channels.slice(0, 3).every((c) => c.stdev < 2)) throw new Error('blank image');
  return square;
}

async function saveImage(id, buf) {
  const square = await toSquare(buf);
  await square.clone().webp({ quality: 88 }).toFile(join(CACHE, `${id}.webp`));
  await square.clone().png().toFile(join(CACHE, `${id}.png`));
}

/**
 * sharp cannot read .ico files, so we open them here. We take the largest picture inside.
 * Modern icons store PNG inside; old ones store a 32-bit or 24-bit bitmap.
 * Returns null when the buffer is not an .ico file.
 */
function readIco(buf) {
  if (buf.length < 6 || buf.readUInt16LE(0) !== 0 || buf.readUInt16LE(2) !== 1) return null;
  const count = buf.readUInt16LE(4);
  let best = null;
  for (let i = 0; i < count; i++) {
    const o = 6 + i * 16;
    if (o + 16 > buf.length) break;
    const w = buf[o] || 256;
    const size = buf.readUInt32LE(o + 8);
    const offset = buf.readUInt32LE(o + 12);
    if (!best || w > best.w) best = { w, size, offset };
  }
  if (!best) throw new Error('empty .ico');
  const data = buf.subarray(best.offset, best.offset + best.size);
  if (data.subarray(0, 4).toString('hex') === '89504e47') return { data }; // PNG inside
  const width = data.readInt32LE(4);
  const height = data.readInt32LE(8) / 2; // the height counts the mask too
  const bpp = data.readUInt16LE(14);
  if (bpp !== 32 && bpp !== 24) throw new Error(`.ico with ${bpp}-bit colour is not supported`);
  const start = data.readUInt32LE(0);
  const stride = Math.ceil((width * bpp) / 32) * 4;
  const out = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    const row = start + (height - 1 - y) * stride; // rows are stored bottom-up
    for (let x = 0; x < width; x++) {
      const p = row + x * (bpp / 8);
      const q = (y * width + x) * 4;
      out[q] = data[p + 2];
      out[q + 1] = data[p + 1];
      out[q + 2] = data[p];
      out[q + 3] = bpp === 32 ? data[p + 3] : 255;
    }
  }
  return { data: out, raw: { width, height, channels: 4 } };
}

// ---------- Reading the result in pages ----------

let manifestCache;
function manifest() {
  if (!manifestCache) {
    try { manifestCache = JSON.parse(readFileSync(MANIFEST, 'utf8')); } catch { manifestCache = {}; }
  }
  return manifestCache;
}

/** The logo of an entry for <img>: { src, source } or null. */
export function getLogo(id) {
  const m = manifest()[id];
  if (!m?.ok || !existsSync(join(PUBLIC, `${id}.webp`))) return null;
  return { src: `/logos/${id}.webp`, source: m.source };
}

/** The logo as a PNG data URL, for the share images (satori). Null when there is none. */
export function getLogoDataUrl(id) {
  const m = manifest()[id];
  const file = join(CACHE, `${id}.png`);
  if (!m?.ok || !existsSync(file)) return null;
  return `data:image/png;base64,${readFileSync(file).toString('base64')}`;
}

// ---------- Company logos ----------
// A company gets a pseudo entry "co-<id>" so the same finder works for it.

/** The pseudo entry used to find a company logo, or null when we have no URL for it. */
export function companyLogoEntry(c) {
  const ghOrg = c.github ? new URL(c.github).pathname.split('/').filter(Boolean)[0] : '';
  const url = c.website || c.huggingface || c.github;
  if (!url && !c.logo) return null;
  return { id: `co-${c.id}`, logo: c.logo || undefined, repo: ghOrg ? `${ghOrg}/_` : undefined, url: url || c.logo };
}

/**
 * The logo of a company for <img>, or null.
 * Order: its own logo (set by hand or its GitHub org), then the logo of one of its entries, then its site icon.
 */
export function getCompanyLogo(c) {
  // Diwan itself: our own logo from public/img (the logo fetch finds none for it).
  if (c.id === 'diwan') return { src: '/img/logo-180.png', source: 'own' };
  const own = getLogo(`co-${c.id}`);
  if (own && own.source !== 'favicon') return own;
  for (const e of c.entries || []) {
    const l = getLogo(e.id);
    if (l) return l;
  }
  return own;
}
