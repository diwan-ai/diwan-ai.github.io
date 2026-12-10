// Checks the built site in dist/. Run after `npm run build`: `npm run check:site`.
// It fails (exit 1) when a rule breaks. Rules:
//  1. every page has exactly one <h1>
//  2. no internal link points to a page or file that does not exist
//  3. no Arabic page shows a raw sector id from the data (e-commerce, open-banking, ...)
//  4. every company row in the index table has a logo <img> or an initial tile
//  5. the home page has at most 6 <section>s with an <h2>
//  6. every page has a unique <title> (60 chars at most) and a unique meta description (120-160 chars)
//  7. every JSON-LD block parses
//  8. no orphan pages: every page has at least one link from another page
// 13. every update, event and community card has a cover <img> with alt text
// 15. every real cover (an item's own share image, /covers/real/) has a credit link to the page it came from
// 14. no dir="auto" on <p>, <h1>-<h3> or <a> (it picks the direction from the first letter and scrambles mixed text)
//  9. canonical, hreflang (ar, en, x-default), og:image (absolute) and og:locale on every indexed page
// 16. the og:image file exists in dist/ and is 1200x630 (the size we tell the share cards)
// 17. heading order: a heading never skips a level going down (h1 then h3 confuses screen readers)
// 18. JSON-LD required fields: Country name, Dataset name/license, Organization name/url on company pages
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { open } from 'node:fs/promises';

const DIST = join(process.cwd(), 'dist');
const SITE = 'https://diwan-ai.github.io';
const RAW_IDS = ['e-commerce', 'open-banking', 'business-software', 'consumer', 'fintech', 'messaging'];
const errors = [];
const warn = [];
const fail = (page, msg) => errors.push(`${page}: ${msg}`);

async function walk(dir) {
  const out = [];
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}

const files = await walk(DIST);
const fileSet = new Set(files.map((f) => '/' + relative(DIST, f).split('\\').join('/')));
const pages = files.filter((f) => f.endsWith('.html') && !/\/google[0-9a-f]+\.html$/.test(f)); // skip search-engine verification files

/** URL path of a built html file: dist/a/b/index.html -> /a/b/ */
const urlOf = (f) => {
  const r = '/' + relative(DIST, f).split('\\').join('/');
  return r.endsWith('/index.html') ? r.slice(0, -'index.html'.length) : r;
};

/** Does an internal path exist in dist/? */
function exists(path) {
  const clean = decodeURI(path.split('#')[0].split('?')[0]);
  if (!clean) return true;
  if (fileSet.has(clean)) return true;
  if (clean.endsWith('/') && fileSet.has(clean + 'index.html')) return true;
  if (fileSet.has(clean + '/index.html')) return true;
  return false;
}

const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// A bare attribute (Astro writes alt="" as just `alt`) counts as an empty value.
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? (new RegExp(`\\s${name}(?=[\\s/>])`).test(tag) ? '' : undefined);

/** Width and height of a PNG, JPEG or WebP file (reads only the first bytes). */
const sizeCache = new Map();
async function imageSize(file) {
  if (sizeCache.has(file)) return sizeCache.get(file);
  const fh = await open(file, 'r');
  const { buffer: b } = await fh.read(Buffer.alloc(65536), 0, 65536, 0);
  await fh.close();
  let r = null;
  if (b.readUInt32BE(0) === 0x89504e47) r = [b.readUInt32BE(16), b.readUInt32BE(20)];
  else if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const k = b.toString('ascii', 12, 16);
    if (k === 'VP8X') r = [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    else if (k === 'VP8 ') r = [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    else if (k === 'VP8L') { const v = b.readUInt32LE(21); r = [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  } else if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length - 9) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m >= 0xc0 && m <= 0xc3) { r = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; break; }
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  sizeCache.set(file, r);
  return r;
}

const titles = new Map();
const descs = new Map();
const inbound = new Map();
const pageUrls = [];

for (const f of pages) {
  const html = await readFile(f, 'utf8');
  const url = urlOf(f);
  const is404 = url.startsWith('/404') || url.startsWith('/en/404');
  const noindex = /<meta name="robots" content="noindex"/.test(html);
  if (!is404) pageUrls.push(url);

  // 1. one h1
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) fail(url, `${h1} <h1> elements`);

  // 2. internal links
  for (const m of html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) {
    const href = m[1].replace(/&amp;/g, '&');
    let path = null;
    if (href.startsWith('/')) path = href;
    else if (href.startsWith(SITE)) path = href.slice(SITE.length) || '/';
    if (!path || path.startsWith('//')) continue;
    if (!exists(path)) fail(url, `broken link ${href}`);
    const target = path.split('#')[0].split('?')[0];
    if (target !== url) {
      if (!inbound.has(target)) inbound.set(target, new Set());
      inbound.get(target).add(url);
    }
  }

  const lang = html.match(/<html[^>]*\slang="([a-z]+)"/)?.[1];
  // 3. raw ids on Arabic pages (visible text only)
  if (lang === 'ar') {
    const body = text(html.split('<body')[1] || '');
    for (const id of RAW_IDS) {
      if (new RegExp(`(^|[^a-z-])${id}([^a-z-]|$)`, 'i').test(body)) fail(url, `raw id "${id}" in Arabic text`);
    }
  }

  // 6. title and description
  if (!is404) {
    const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] || '');
    const desc = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] || '');
    if (!title) fail(url, 'no <title>');
    if ([...title].length > 60) fail(url, `title is ${[...title].length} chars (max 60): ${title}`);
    if ([...desc].length < 120 || [...desc].length > 160) fail(url, `description is ${[...desc].length} chars (120-160)`);
    if (titles.has(title)) fail(url, `same title as ${titles.get(title)}`);
    else titles.set(title, url);
    if (descs.has(desc)) fail(url, `same description as ${descs.get(desc)}`);
    else descs.set(desc, url);
  }

  // 7. JSON-LD parses
  const lds = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { lds.push(JSON.parse(m[1])); } catch (err) { fail(url, `JSON-LD does not parse: ${err.message}`); }
  }

  // 10. event and news pages carry their structured data
  if (/^(\/en)?\/events\/[^/]+\/$/.test(url)) {
    const ev = lds.find((x) => x['@type'] === 'Event');
    if (!ev) fail(url, 'no Event JSON-LD');
    else {
      if (!/^\d{4}-\d{2}-\d{2}/.test(ev.startDate || '')) fail(url, 'Event JSON-LD has no valid startDate');
      for (const k of ['name', 'location', 'eventAttendanceMode', 'url']) if (!ev[k]) fail(url, `Event JSON-LD has no ${k}`);
    }
  }
  if (/^(\/en)?\/updates\/[^/]+\/$/.test(url)) {
    const na = lds.find((x) => x['@type'] === 'NewsArticle');
    if (!na) fail(url, 'no NewsArticle JSON-LD');
    else for (const k of ['headline', 'datePublished', 'publisher', 'isBasedOn', 'image']) if (!na[k]) fail(url, `NewsArticle JSON-LD has no ${k}`);
  }

  // 12. RSS link in the head
  if (!is404 && !/<link rel="alternate" type="application\/rss\+xml" href="[^"]+updates\.xml"/.test(html)) fail(url, 'no RSS <link> in the head');

  // 9. head tags
  if (!is404 && !noindex) {
    if (!/<link rel="canonical" href="https:\/\//.test(html)) fail(url, 'no absolute canonical');
    for (const h of ['ar', 'en', 'x-default']) if (!html.includes(`hreflang="${h}"`)) fail(url, `no hreflang ${h}`);
    if (!/<meta property="og:image" content="https:\/\//.test(html)) fail(url, 'og:image is not absolute');
    if (!html.includes('property="og:locale"')) fail(url, 'no og:locale');
    if (!html.includes('name="twitter:card"')) fail(url, 'no twitter:card');
    // 16. the share image file is there and has the right size
    const og = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1] || '';
    if (og.startsWith(SITE)) {
      const p = og.slice(SITE.length);
      if (!fileSet.has(p)) fail(url, `og:image file missing: ${p}`);
      else {
        const wh = await imageSize(join(DIST, p));
        if (!wh || wh[0] !== 1200 || wh[1] !== 630) fail(url, `og:image is ${wh ? wh.join('x') : 'unknown size'}, not 1200x630: ${p}`);
      }
    }
  }

  // 17. heading order (no skipped level going down)
  {
    let prev = 0;
    for (const m of html.matchAll(/<h([1-6])[\s>]/g)) {
      const n = Number(m[1]);
      if (prev && n > prev + 1) { fail(url, `heading order: <h${n}> after <h${prev}>`); break; }
      prev = n;
    }
  }

  // 18. JSON-LD required fields
  const walkLd = function* (o) {
    if (Array.isArray(o)) for (const v of o) yield* walkLd(v);
    else if (o && typeof o === 'object') { yield o; for (const v of Object.values(o)) yield* walkLd(v); }
  };
  for (const o of walkLd(lds)) {
    const t = o['@type'];
    if (t === 'Country' && !o.name) fail(url, 'Country JSON-LD has no name');
    if (t === 'Dataset') for (const k of ['name', 'license']) if (!o[k]) fail(url, `Dataset JSON-LD has no ${k}`);
  }
  if (/^(\/en)?\/company\/[^/]+\/$/.test(url)) {
    const org = lds.find((x) => x['@type'] === 'Organization');
    if (!org) fail(url, 'no Organization JSON-LD');
    else for (const k of ['name', 'url']) if (!org[k]) fail(url, `Organization JSON-LD has no ${k}`);
  }

  // 4. company logos in the index table
  if (url === '/agent-ready-index/' || url === '/en/agent-ready-index/') {
    const table = html.match(/<table>\s*<caption[\s\S]*?<\/table>/)?.[0] || '';
    const rows = [...table.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => m[1]).filter((r) => r.includes('<td'));
    if (!rows.length) fail(url, 'no rows in the index table');
    rows.forEach((r, i) => {
      if (!/<img\b/.test(r) && !/co-initial/.test(r)) fail(url, `index row ${i + 1} has no logo or initial tile`);
    });
  }

  // 5. home sections
  if (url === '/' || url === '/en/') {
    const sections = [...html.matchAll(/<section\b[\s\S]*?<\/section>/g)].filter((m) => /<h2[\s>]/.test(m[0])).length;
    if (sections > 6) fail(url, `${sections} sections with an h2 (max 6)`);
  }

  // 13. cover image on every update, event and community card
  for (const m of html.matchAll(/<article class="card (?:upd-card|comm-card)[^"]*">([\s\S]*?)<\/article>/g)) {
    const img = m[1].match(/<img\b[^>]*class="card-cover"[^>]*>/)?.[0];
    if (!img) fail(url, `card without a cover image: ${text(m[1]).trim().slice(0, 60)}`);
    else if (!attr(img, 'alt')) fail(url, `cover image without alt text: ${img.slice(0, 80)}`);
    if (img && /src="\/covers\/real\//.test(img) && !/<a\b[^>]*class="[^"]*cover-credit[^"]*"[^>]*href="https?:\/\/[^"]+"|<a\b[^>]*href="https?:\/\/[^"]+"[^>]*class="[^"]*cover-credit/.test(m[1])) {
      fail(url, `real cover without a credit link: ${img.slice(0, 80)}`);
    }
  }

  // 15. a real cover on an item page sits in a <figure> with a credit link in its caption
  for (const m of html.matchAll(/<img\b[^>]*class="cover-hero"[^>]*>/g)) {
    if (!/src="\/covers\/real\//.test(m[0])) continue;
    const fig = html.slice(html.lastIndexOf('<figure', m.index), html.indexOf('</figure>', m.index));
    if (!/<figcaption[\s\S]*class="cover-credit"[^>]*href="https?:\/\//.test(fig) && !/<figcaption[\s\S]*href="https?:\/\/[^"]+"[^>]*class="cover-credit"/.test(fig)) fail(url, `real cover without a credit caption: ${m[0].slice(0, 80)}`);
  }

  // 14. no dir="auto" on text blocks and links
  for (const m of html.matchAll(/<(p|h[1-3]|a)\b[^>]*\sdir="auto"[^>]*>/g)) fail(url, `dir="auto" on <${m[1]}>: ${m[0].slice(0, 80)}`);

  // images need alt, width and height
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (attr(m[0], 'alt') === undefined) fail(url, `img without alt: ${m[0].slice(0, 80)}`);
    if (!attr(m[0], 'width') || !attr(m[0], 'height')) fail(url, `img without width/height: ${m[0].slice(0, 80)}`);
  }
}

// 11. feeds: RSS parses, iCal files start right
for (const feed of ['/updates.xml', '/en/updates.xml']) {
  if (!fileSet.has(feed)) { fail(feed, 'missing RSS feed'); continue; }
  const x = await readFile(join(DIST, feed), 'utf8');
  if (!/^<\?xml[^>]*\?>\s*<rss version="2\.0"/.test(x)) fail(feed, 'not an RSS 2.0 document');
  if (!/<channel>[\s\S]*<title>[^<]+<\/title>[\s\S]*<link>https:\/\/[^<]+<\/link>[\s\S]*<\/channel>/.test(x)) fail(feed, 'channel needs a title and a link');
  const items = [...x.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
  if (items.length > 50) fail(feed, `${items.length} items (max 50)`);
  items.forEach((it, i) => {
    for (const k of ['title', 'link', 'guid', 'pubDate']) if (!new RegExp(`<${k}[^>]*>[^<]+</${k}>`).test(it)) fail(feed, `item ${i + 1} has no ${k}`);
    if (it.includes('<![CDATA[') || /&(?!amp;|lt;|gt;|quot;|#\d+;)/.test(it)) fail(feed, `item ${i + 1} has unescaped text`);
  });
  if ((x.match(/<item>/g) || []).length !== (x.match(/<\/item>/g) || []).length) fail(feed, 'unbalanced <item> tags');
}
for (const f of [...fileSet].filter((p) => p.endsWith('.ics'))) {
  const x = await readFile(join(DIST, f), 'utf8');
  if (!x.startsWith('BEGIN:VCALENDAR')) fail(f, 'iCal file does not start with BEGIN:VCALENDAR');
  if (!x.trimEnd().endsWith('END:VCALENDAR')) fail(f, 'iCal file does not end with END:VCALENDAR');
  if ((x.match(/BEGIN:VEVENT/g) || []).length !== (x.match(/END:VEVENT/g) || []).length) fail(f, 'unbalanced VEVENT blocks');
}
if (!fileSet.has('/events.ics')) fail('/events.ics', 'missing calendar feed');

// 8. orphan pages (the home pages are the roots)
for (const url of pageUrls) {
  if (url === '/' || url === '/en/') continue;
  if (/^\/google[0-9a-f]+\.html$/.test(url)) continue; // search-engine verification file, not a page
  const from = inbound.get(url);
  if (!from || from.size === 0) fail(url, 'orphan page (no link from another page)');
}

// Counts by kind, for the report.
const kinds = {};
for (const url of pageUrls) {
  const k = url.replace(/^\/en\//, '/').split('/')[1] || 'home';
  kinds[k] = (kinds[k] || 0) + 1;
}
console.log(`Pages: ${pageUrls.length}`);
console.log(Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
if (warn.length) console.log(warn.join('\n'));
if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n` + errors.slice(0, 200).join('\n'));
  process.exit(1);
}
console.log('check:site passed');
