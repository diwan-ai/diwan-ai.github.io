// Cover images for updates: events, news (releases and company updates), communities and directory digests.
//
// Each cover = an AI-generated background (public/img/covers/, one picture per kind, 2 variants)
// + a layer drawn at build time with satori (see og.js): kind badge, logo, and (share images only, one script only) the title,
// and the company logo when the item is linked to a company.
//
// Files:
//   .cache/covers/<hash>.webp and <hash>.jpg   the cache (kept between builds; the hash covers all inputs)
//   public/covers/<lang>/<id>.webp            card size, 16:9 (640x360), shown on cards and item pages
//   public/covers/<lang>/<id>.jpg             share size (1200x630), the og:image of event and news pages
// New items (also robot items) get their cover on the next build. A failed cover never stops the build:
// the card then shows the plain background.
import { mkdir, copyFile, rm, readdir, unlink, utimes, stat } from 'node:fs/promises';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { h, cut, getFonts, diwanLogo, companyLogoData } from './og.js';
import { t } from './i18n.js';
import { realCoverOf } from './realcovers.js';
import { getFeed, txt, kindLabel, eventKind, eventDates, eventPlace, digestTitle, communityKind, cityName } from './updates.js';

const CACHE = join(process.cwd(), '.cache/covers');
const PUBLIC = join(process.cwd(), 'public/covers');
const BG_DIR = join(process.cwd(), 'public/img/covers');
const VERSION = 'v3'; // change it to redraw every cover

/** Card size (16:9) and share size. */
export const CARD = { w: 640, h: 360 };
export const SHARE = { w: 1200, h: 630 };

// ---------- Background per kind ----------

const EVENT_BG = { conference: 'event-conference', summit: 'event-conference', meetup: 'event-meetup', hackathon: 'event-hackathon', 'shared-task': 'event-hackathon', workshop: 'event-workshop', webinar: 'event-workshop' };

/** A small stable number from a text, so neighbours get different variants. */
const hashNum = (s) => createHash('sha1').update(s).digest().readUInt32BE(0);

/** Name of the background picture (without size and extension), e.g. 'release-2'. */
export function backgroundOf(kind, sub, id) {
  const base = kind === 'event' ? EVENT_BG[sub] || 'event-conference'
    : kind === 'directory' ? 'new-entry'
      : kind === 'community' ? 'community'
        : kind === 'company-update' ? 'company-update' : 'release';
  return `${base}-${(hashNum(id) % 2) + 1}`;
}

/** The plain background for <img> (card size), used when an item has no cover file. */
export const backgroundSrc = (name) => `/img/covers/${name}-640.webp`;

// ---------- The list of covers ----------

/**
 * Every cover the site needs: { id, lang, kind, bg, badge, date, sub, title, titleEn, logo, share }.
 * share = true when the item has its own page (events and news), so it needs the 1200x630 image too.
 */
export async function coverItems() {
  const feed = await getFeed();
  const out = [];
  for (const lang of ['ar', 'en']) {
    const L = t(lang);
    for (const e of feed.events) {
      const title = txt(e, 'title', lang);
      out.push({ id: e.id, lang, kind: 'event', bg: backgroundOf('event', e.kind, e.id), badge: eventKind(e.kind, lang), date: eventDates(e), sub: eventPlace(e, lang), title: title.text, titleEn: title.en, company: feed.companyOf(e), share: true });
    }
    for (const n of feed.news) {
      const title = txt(n, 'title', lang);
      out.push({ id: n.id, lang, kind: n.kind, bg: backgroundOf(n.kind, '', n.id), badge: kindLabel(n.kind, lang), date: n.date, sub: '', title: title.text, titleEn: title.en, company: feed.companyOf(n), share: true });
    }
    for (const c of feed.communities) {
      const name = txt(c, 'name', lang);
      const where = c.cities.map((x) => cityName(x, lang)).join(lang === 'ar' ? '، ' : ', ');
      out.push({ id: c.id, lang, kind: 'community', bg: backgroundOf('community', '', c.id), badge: L.community, sub: [where, communityKind(c.kind, lang)].filter(Boolean).join(' · '), title: name.text, titleEn: name.en, share: false });
    }
    for (const d of feed.digests) {
      out.push({ id: d.id, lang, kind: 'directory', bg: backgroundOf('directory', '', d.id), badge: kindLabel('directory', lang), date: d.date, sub: '', title: digestTitle(d.entries.length, lang), titleEn: false, share: false });
    }
  }
  return out;
}

// ---------- Drawing ----------

let bgData = new Map();
function bgDataUrl(name) {
  if (!bgData.has(name)) bgData.set(name, `data:image/jpeg;base64,${readFileSync(join(BG_DIR, `${name}.jpg`)).toString('base64')}`);
  return bgData.get(name);
}

/**
 * The satori tree of one cover. The layout is made for a 1200 px wide canvas;
 * the card is drawn at 960x540 (without the date row) and made smaller, so text stays sharp and the same size relative to the image.
 * Arabic text is right aligned; the logo sits at the start side (right in Arabic).
 */
function coverTree(c, width, height, compact = false) {
  const rtl = c.lang === 'ar' && !c.titleEn;
  const pageRtl = c.lang === 'ar';
  const L = t(c.lang);
  // The card shows the title in HTML right under the cover, so the small card cover has no title.
  // satori has no full bidi support: Arabic mixed with Latin words comes out in the wrong order,
  // so a share image draws the title only when it is in one script.
  const mixed = /[A-Za-z]/.test(c.title) && /[\u0600-\u06FF]/.test(c.title);
  const showTitle = !compact && !mixed;
  const title = cut(c.title, 90);
  const logoBox = showTitle ? 104 : 150;
  const titleSize = title.length > 60 ? 50 : title.length > 36 ? 58 : 66;
  return h('div', { width, height, display: 'flex', fontFamily: 'PlexAr, PlexLa', color: '#fff', backgroundColor: '#0b3d2e' }, [
    { type: 'img', props: { src: bgDataUrl(c.bg), width, height: Math.round(width * 9 / 16) > height ? Math.round(width * 9 / 16) : height, style: { position: 'absolute', top: 0, left: 0, width, height, objectFit: 'cover' } } },
    // Dark layer: light on top, strong at the bottom, so white text always reads.
    h('div', { position: 'absolute', top: 0, left: 0, width, height, backgroundImage: 'linear-gradient(180deg, rgba(4,32,24,0.55) 0%, rgba(4,32,24,0.25) 30%, rgba(4,32,24,0.78) 62%, rgba(4,32,24,0.95) 100%)' }),
    h('div', {
      position: 'absolute', top: 44, left: 56, width: width - 112, height: height - 88,
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between', direction: pageRtl ? 'rtl' : 'ltr',
    }, [
      // Top row: Diwan mark, kind badge, then the date.
      h('div', { display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 16 }, [
        { type: 'img', props: { src: diwanLogo(), width: 56, height: 56, style: { borderRadius: 14 } } },
        h('div', { display: 'flex', fontSize: 30, fontWeight: 700, padding: '6px 22px', borderRadius: 999, backgroundColor: '#c9a227', color: '#0b2a20' }, c.badge),
      ]),
      h('div', { display: 'flex', flexDirection: 'column', gap: 16 }, [
        h('div', { display: 'flex', flexDirection: 'row', alignItems: 'flex-end', gap: 28 }, [
          c.logo ? h('div', { display: 'flex', width: logoBox, height: logoBox, flexShrink: 0, borderRadius: 26, backgroundColor: '#fff', padding: 10 }, [
            { type: 'img', props: { src: c.logo, width: logoBox - 20, height: logoBox - 20, style: { borderRadius: 16 } } },
          ]) : null,
          !showTitle ? null : h('div', { display: 'flex', flex: 1, fontSize: titleSize, fontWeight: 700, lineHeight: 1.25, textAlign: rtl ? 'right' : 'left', direction: rtl ? 'rtl' : 'ltr', textShadow: '0 2px 12px rgba(0,0,0,0.5)' }, title),
        ].filter(Boolean)),
        // The card shows the date and place in HTML under the cover, so the small card cover leaves this row out.
        compact ? null : h('div', { display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', fontSize: 28, color: '#e6d6a0' }, [
          // The date sits in its own left-to-right box: inside Arabic text satori would flip its digits.
          h('div', { display: 'flex', flexDirection: 'row', gap: 14 }, [
            c.date ? h('div', { display: 'flex', direction: 'ltr' }, c.date) : null,
            c.date && c.sub ? h('div', { display: 'flex' }, '·') : null,
            c.sub ? h('div', { display: 'flex' }, cut(c.sub, 56)) : null,
          ].filter(Boolean)),
          h('div', { display: 'flex', fontSize: 24, color: '#cfe3da' }, L.siteName),
        ]),
      ].filter(Boolean)),
    ]),
  ]);
}

async function render(c, width, height, compact = false) {
  const svg = await satori(coverTree(c, width, height, compact), { width, height, fonts: getFonts() });
  return new Resvg(svg).render().asPng();
}

// ---------- Build step ----------

let sharpLib;
const sharp = async (input) => (sharpLib ??= (await import('sharp')).default)(input);

const bgStamp = (name) => {
  try { return statSync(join(BG_DIR, `${name}.jpg`)).size; } catch { return 0; }
};

/** Make every cover (from the cache when nothing changed). Safe: never throws. */
export async function syncCovers(log = console) {
  try {
    const started = Date.now();
    await mkdir(CACHE, { recursive: true });
    await rm(PUBLIC, { recursive: true, force: true });
    await mkdir(join(PUBLIC, 'ar'), { recursive: true });
    await mkdir(join(PUBLIC, 'en'), { recursive: true });
    const items = await coverItems();
    const used = new Set();
    let made = 0;
    let failed = 0;
    const seen = new Set();
    for (const c of items) {
      const where = `${c.lang}/${c.id}`;
      if (seen.has(where)) { log.warn?.(`[covers] same id twice: ${where}`); continue; }
      seen.add(where);
      try {
        c.logo = c.company ? companyLogoData(c.company) : null;
        const key = createHash('sha1').update(JSON.stringify([VERSION, c.lang, c.bg, bgStamp(c.bg), c.badge, c.date || '', c.sub, c.title, c.titleEn, c.logo || '', c.share])).digest('hex').slice(0, 16);
        const webp = join(CACHE, `${key}.webp`);
        const jpg = join(CACHE, `${key}.jpg`);
        if (!existsSync(webp) || (c.share && !existsSync(jpg))) {
          const card = await render(c, 960, 540, true); // a smaller canvas, so text is larger on the card
          await (await sharp(card)).resize(CARD.w, CARD.h).webp({ quality: 78 }).toFile(webp);
          if (c.share) {
            const share = await render(c, SHARE.w, SHARE.h);
            await (await sharp(share)).jpeg({ quality: 82, progressive: true, mozjpeg: true }).toFile(jpg);
          }
          made++;
        }
        used.add(`${key}.webp`);
        await copyFile(webp, join(PUBLIC, c.lang, `${c.id}.webp`));
        if (c.share) {
          used.add(`${key}.jpg`);
          await copyFile(jpg, join(PUBLIC, c.lang, `${c.id}.jpg`));
        }
      } catch (err) {
        failed++;
        log.warn?.(`[covers] ${where}: ${err.message}`);
      }
    }
    // Mark the used cache files, and remove files no item used for 30 days (so a build with other data keeps the cache).
    const now = new Date();
    for (const f of await readdir(CACHE)) {
      const p = join(CACHE, f);
      if (used.has(f)) await utimes(p, now, now);
      else if (now - (await stat(p)).mtimeMs > 30 * 86400000) await unlink(p);
    }
    log.info?.(`${seen.size} covers (${made} drawn, ${seen.size - made - failed} from cache, ${failed} failed) in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  } catch (err) {
    log.warn?.(`[covers] skipped: ${err.message}`);
  }
}

// ---------- Reading the result in pages ----------

/**
 * The cover of an item for <img>: { src, share, credit } (share is null for items without a page).
 * A real cover (the item's own share image, see realcovers.js) comes first; credit = { page, domain } then.
 * Else the generated cover, else the plain background.
 */
export function coverOf(id, lang, fallbackBg) {
  const real = realCoverOf(id);
  if (real) return { src: real.src, share: real.share, credit: { page: real.page, domain: real.domain } };
  const card = join(PUBLIC, lang, `${id}.webp`);
  if (existsSync(card)) {
    const share = existsSync(join(PUBLIC, lang, `${id}.jpg`)) ? `/covers/${lang}/${id}.jpg` : null;
    return { src: `/covers/${lang}/${id}.webp`, share, credit: null };
  }
  return fallbackBg ? { src: backgroundSrc(fallbackBg), share: null, credit: null } : null;
}
