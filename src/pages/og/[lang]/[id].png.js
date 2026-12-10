// Share image (Open Graph, 1200x630) for each entry page, made at build time.
// satori draws the layout to SVG with the IBM Plex Sans Arabic font; resvg turns it into PNG.
// Note: with direction rtl, satori mirrors flex rows; text blocks use textAlign right.
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getEntries } from '../../../lib/data.js';
import { typeOne, t } from '../../../lib/i18n.js';
import { getLogoDataUrl } from '../../../lib/logos.js';

const FONT_DIR = join(process.cwd(), 'node_modules/@fontsource/ibm-plex-sans-arabic/files');
const font = (sub, w) => readFileSync(join(FONT_DIR, `ibm-plex-sans-arabic-${sub}-${w}-normal.woff`));
let fonts;
function getFonts() {
  fonts ??= [
    { name: 'PlexAr', data: font('arabic', 700), weight: 700 },
    { name: 'PlexAr', data: font('arabic', 400), weight: 400 },
    { name: 'PlexLa', data: font('latin', 700), weight: 700 },
    { name: 'PlexLa', data: font('latin', 400), weight: 400 },
  ];
  return fonts;
}
const logo = `data:image/png;base64,${readFileSync(join(process.cwd(), 'public/img/logo-180.png')).toString('base64')}`;

export async function getStaticPaths() {
  const entries = await getEntries();
  return ['ar', 'en'].flatMap((lang) => entries.map((e) => ({ params: { lang, id: e.id }, props: { e } })));
}

const h = (type, style, children) => ({ type, props: { style, children } });

export async function GET({ params, props }) {
  const { lang } = params;
  const { e } = props;
  const rtl = lang === 'ar';
  const L = t(lang);
  // satori mirrors flex rows itself when direction is rtl.
  const row = 'row';
  const align = 'stretch';
  const text = { textAlign: rtl ? 'right' : 'left' };
  const name = e.name.length > 48 ? `${e.name.slice(0, 46)}…` : e.name;
  const pubLogo = getLogoDataUrl(e.id);
  const summary = e.summary[lang].length > 150 ? `${e.summary[lang].slice(0, 148)}…` : e.summary[lang];

  // The root has no padding: satori adds padding outside a fixed size. The inner box is placed by hand.
  const tree = h('div', {
    width: 1200, height: 630, display: 'flex', fontFamily: 'PlexAr, PlexLa', color: '#fff',
    backgroundImage: 'linear-gradient(135deg, #072d23 0%, #0b4d3b 60%, #1f7a7a 100%)',
  }, [h('div', {
    position: 'absolute', top: 56, left: 64, width: 1072, height: 518,
    display: 'flex', flexDirection: 'column', justifyContent: 'space-between', direction: rtl ? 'rtl' : 'ltr',
  }, [
    h('div', { display: 'flex', flexDirection: row, alignItems: 'center', gap: 20 }, [
      { type: 'img', props: { src: logo, width: 72, height: 72, style: { borderRadius: 16 } } },
      h('div', { display: 'flex', fontSize: 40, fontWeight: 700 }, L.siteName),
      h('div', { display: 'flex', fontSize: 26, color: '#c9a24b', padding: '6px 18px', border: '2px solid #c9a24b', borderRadius: 999 }, typeOne(e.type, lang)),
    ]),
    h('div', { display: 'flex', flexDirection: 'column', alignItems: align, gap: 18 }, [
      pubLogo
        ? h('div', { display: 'flex', flexDirection: row, alignItems: 'center', gap: 28 }, [
          // The publisher logo on a white rounded square, so dark and see-through logos both show.
          h('div', { display: 'flex', width: 112, height: 112, flexShrink: 0, borderRadius: 24, backgroundColor: '#fff', padding: 8 }, [
            { type: 'img', props: { src: pubLogo, width: 96, height: 96, style: { borderRadius: 16 } } },
          ]),
          h('div', { ...text, flex: 1, fontSize: 64, fontWeight: 700, lineHeight: 1.2 }, name),
        ])
        : h('div', { ...text, fontSize: 68, fontWeight: 700, lineHeight: 1.2 }, name),
      h('div', { ...text, fontSize: 32, lineHeight: 1.6, color: '#dcefe7' }, summary),
    ]),
    h('div', { display: 'flex', flexDirection: row, justifyContent: 'space-between', alignItems: 'center', fontSize: 26, color: '#cfe3da' }, [
      h('div', { display: 'flex', padding: '6px 18px', borderRadius: 999, backgroundColor: e.official ? '#e3f1ec' : '#f7efdc', color: e.official ? '#0b4d3b' : '#85631a', fontWeight: 700 }, e.official ? L.official : L.community),
      h('div', { display: 'flex' }, 'diwan-ai.github.io'),
    ]),
  ])]);

  const svg = await satori(tree, { width: 1200, height: 630, fonts: getFonts() });
  const png = new Resvg(svg).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
}
