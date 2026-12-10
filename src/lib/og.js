// Share images (Open Graph, 1200x630), made at build time with satori (layout -> SVG) and resvg (SVG -> PNG).
// Used by entry pages (/og/<lang>/<id>.png) and by hub, door, company and topic pages (/og/page/<lang>/<key>.png).
// Note: with direction rtl, satori mirrors flex rows; text blocks use textAlign right.
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getCatalog, facetPath } from './catalog.js';
import { t, regionLabel } from './i18n.js';
import { getLogo, getLogoDataUrl } from './logos.js';
import { getCountryData, CW, regionGroupLabel } from './countries.js';

const FONT_DIR = join(process.cwd(), 'node_modules/@fontsource/ibm-plex-sans-arabic/files');
const font = (sub, w) => readFileSync(join(FONT_DIR, `ibm-plex-sans-arabic-${sub}-${w}-normal.woff`));
let fonts;
export function getFonts() {
  fonts ??= [
    { name: 'PlexAr', data: font('arabic', 700), weight: 700 },
    { name: 'PlexAr', data: font('arabic', 400), weight: 400 },
    { name: 'PlexLa', data: font('latin', 700), weight: 700 },
    { name: 'PlexLa', data: font('latin', 400), weight: 400 },
  ];
  return fonts;
}
let siteLogo;
/** The Diwan logo as a data URL. */
export function diwanLogo() {
  siteLogo ??= `data:image/png;base64,${readFileSync(join(process.cwd(), 'public/img/logo-180.png')).toString('base64')}`;
  return siteLogo;
}

/** A satori element: h('div', style, children). */
export const h = (type, style, children) => ({ type, props: { style, children } });

/** Short text for the image: cut at max characters. */
export const cut = (s, max) => (s.length > max ? `${s.slice(0, max - 2)}…` : s);

/** Draw a tree to a PNG Response. */
export async function pngResponse(tree) {
  const svg = await satori(tree, { width: 1200, height: 630, fonts: getFonts() });
  const png = new Resvg(svg).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
}

/** The Diwan frame: green gradient, logo + site name + a gold label on top, the body, the site address at the bottom. */
export function frame(lang, label, body, footerLeft = null) {
  const L = t(lang);
  const rtl = lang === 'ar';
  return h('div', {
    width: 1200, height: 630, display: 'flex', fontFamily: 'PlexAr, PlexLa', color: '#fff',
    backgroundImage: 'linear-gradient(135deg, #072d23 0%, #0b4d3b 60%, #1f7a7a 100%)',
  }, [h('div', {
    // The root has no padding: satori adds padding outside a fixed size. The inner box is placed by hand.
    position: 'absolute', top: 56, left: 64, width: 1072, height: 518,
    display: 'flex', flexDirection: 'column', justifyContent: 'space-between', direction: rtl ? 'rtl' : 'ltr',
  }, [
    h('div', { display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 20 }, [
      { type: 'img', props: { src: diwanLogo(), width: 72, height: 72, style: { borderRadius: 16 } } },
      h('div', { display: 'flex', fontSize: 40, fontWeight: 700 }, L.siteName),
      h('div', { display: 'flex', fontSize: 26, color: '#c9a24b', padding: '6px 18px', border: '2px solid #c9a24b', borderRadius: 999 }, label),
    ]),
    body,
    h('div', { display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', fontSize: 26, color: '#cfe3da' }, [
      footerLeft || h('div', { display: 'flex' }, L.tagline),
      h('div', { display: 'flex' }, 'diwan-ai.github.io'),
    ]),
  ])]);
}

/** Title (with an optional logo on a white square) and one line under it. */
export function titleBlock(lang, title, sub, logo) {
  const text = { textAlign: lang === 'ar' ? 'right' : 'left' };
  return h('div', { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 18 }, [
    logo
      ? h('div', { display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 28 }, [
        // White rounded square, so dark and see-through logos both show.
        h('div', { display: 'flex', width: 112, height: 112, flexShrink: 0, borderRadius: 24, backgroundColor: '#fff', padding: 8 }, [
          { type: 'img', props: { src: logo, width: 96, height: 96, style: { borderRadius: 16 } } },
        ]),
        h('div', { ...text, flex: 1, fontSize: 64, fontWeight: 700, lineHeight: 1.2 }, title),
      ])
      : h('div', { ...text, fontSize: 68, fontWeight: 700, lineHeight: 1.2 }, title),
    sub ? h('div', { ...text, fontSize: 32, lineHeight: 1.6, color: '#dcefe7' }, sub) : null,
  ].filter(Boolean));
}

// ---------- Cards for hub, door, company and topic pages ----------

/** Path of the share image of a page, e.g. ogPage('ar', 'company-salla'). */
export const ogPage = (lang, key) => `/og/page/${lang}/${key}.png`;

/** The company logo as a PNG data URL, in the same order as getCompanyLogo. Null when there is none. */
export function companyLogoData(c) {
  const own = getLogo(`co-${c.id}`);
  if (own && own.source !== 'favicon') return getLogoDataUrl(`co-${c.id}`);
  for (const e of c.entries || []) {
    const d = getLogoDataUrl(e.id);
    if (d) return d;
  }
  return own ? getLogoDataUrl(`co-${c.id}`) : null;
}

// "Label: number" works in both languages without plural rules.
const counts = (L, n, official) => `${L.entriesCount}: ${n} · ${L.officialCount}: ${official}`;

/** Every page card: { key, lang, label, title, sub, logo }. The titles follow the page titles. */
export async function pageCards() {
  const cat = await getCatalog();
  const cards = [];
  for (const lang of ['ar', 'en']) {
    const L = t(lang);
    const live = (k) => cat.facets[k].filter((f) => f.count > 0);
    // Hubs
    cards.push(
      { key: 'hub-industry', lang, label: L.industries, title: L.industriesHubTitle, sub: `${L.industries}: ${live('industry').length} · ${L.tasks}: ${live('task').length}` },
      { key: 'hub-task', lang, label: L.tasks, title: L.tasksHubTitle, sub: `${L.tasks}: ${live('task').length}` },
      { key: 'hub-works-with', lang, label: L.worksWith, title: L.toolsHubTitle, sub: live('works-with').map((f) => f[lang]).slice(0, 5).join(' · ') },
      { key: 'hub-company', lang, label: L.companies, title: L.companiesHubTitle, sub: `${L.companies}: ${cat.companies.length}` },
    );
    // Doors
    for (const d of cat.doors) {
      cards.push({ key: `door-${d.id}`, lang, label: L.directory, title: d[lang], sub: counts(L, d.items.length, d.items.filter((e) => e.official).length) });
    }
    // Industry, task and works-with pages
    for (const kind of ['industry', 'task', 'works-with']) {
      for (const f of live(kind)) {
        const name = f[lang];
        const title = kind === 'works-with'
          ? (lang === 'ar' ? `موارد عربية تعمل مع ${name}` : `Arabic AI that works with ${name}`)
          : kind === 'task'
            ? (lang === 'ar' ? `${name} بالذكاء الاصطناعي` : `${name} with AI`)
            : (lang === 'ar' ? `الذكاء الاصطناعي العربي لقطاع ${name}` : `Arabic AI for ${name}`);
        const label = kind === 'industry' ? L.industry : kind === 'task' ? L.task : L.worksWith;
        cards.push({ key: `${kind}-${f.id}`, lang, label, title, sub: counts(L, f.items.length, f.items.filter((e) => e.official).length), path: facetPath(kind, f.id) });
      }
    }
    // Company pages
    for (const c of cat.companies) {
      const bits = [
        c.country && regionLabel(c.country, lang),
        c.entries.length ? `${L.entriesCount}: ${c.entries.length}` : '',
        c.scan ? `${L.agentReady}: ${c.scan.score}/100` : '',
      ].filter(Boolean);
      cards.push({ key: `company-${c.id}`, lang, label: L.company, title: c.name[lang], sub: bits.join(' · '), logo: companyLogoData(c) });
    }
    // Country hub and profiles (none when the data has no countries)
    const cdata = await getCountryData();
    if (cdata.list.length) {
      const W = CW[lang];
      cards.push({ key: 'hub-country', lang, label: W.countries, title: W.hubTitle, sub: `${W.countries}: ${cdata.list.length}` });
      for (const c of cdata.list) {
        cards.push({ key: `country-${c.id}`, lang, label: W.country, title: lang === 'ar' ? `الذكاء الاصطناعي في ${c.name.ar}` : `AI in ${c.name.en}`, sub: [regionGroupLabel(c.region, lang), W.status[c.strategy_status], W.authCount(c.authorities.length)].join(' · ') });
      }
    }
  }
  return cards;
}

/** The PNG of one page card. */
export function cardResponse(card) {
  const title = cut(card.title, card.logo ? 56 : 64);
  return pngResponse(frame(card.lang, card.label, titleBlock(card.lang, title, cut(card.sub || '', 120), card.logo)));
}
