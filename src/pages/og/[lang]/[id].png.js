// Share image (Open Graph, 1200x630) for each entry page, made at build time. The drawing helpers are in lib/og.js.
import { getEntries } from '../../../lib/data.js';
import { typeOne, t } from '../../../lib/i18n.js';
import { getLogoDataUrl } from '../../../lib/logos.js';
import { h, cut, frame, titleBlock, pngResponse } from '../../../lib/og.js';

export async function getStaticPaths() {
  const entries = await getEntries();
  return ['ar', 'en'].flatMap((lang) => entries.map((e) => ({ params: { lang, id: e.id }, props: { e } })));
}

export async function GET({ params, props }) {
  const { lang } = params;
  const { e } = props;
  const L = t(lang);
  const body = titleBlock(lang, cut(e.name, 48), cut(e.summary[lang], 150), getLogoDataUrl(e.id));
  const badge = h('div', { display: 'flex', padding: '6px 18px', borderRadius: 999, backgroundColor: e.official ? '#e3f1ec' : '#f7efdc', color: e.official ? '#0b4d3b' : '#85631a', fontWeight: 700 }, e.official ? L.official : L.community);
  return pngResponse(frame(lang, typeOne(e.type, lang), body, badge));
}
