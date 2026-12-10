// The updates section: events, communities, news (releases and company updates) and "new in the directory".
// All pages read from getFeed(), so lists, counts, feeds and the home page always match.
import { getUpdates } from './data.js';
import { getCatalog } from './catalog.js';
import { t, REPO, regionLabel, localePath } from './i18n.js';

/** Today (YYYY-MM-DD). DIWAN_TODAY can fix it for tests. */
export const TODAY = process.env.DIWAN_TODAY || new Date().toISOString().slice(0, 10);

export const eventEnd = (e) => e.ends || e.starts;
export const isUpcoming = (e) => eventEnd(e) >= TODAY;

/**
 * Text of an item in a language. Robot items may have no Arabic yet: then the English text is used,
 * and `en` is true so the page can show a small «بالإنجليزية» tag and lang="en".
 */
export function txt(item, field, lang) {
  const v = item[field] || {};
  if (lang === 'ar' && !v.ar) return { text: v.en || '', en: true };
  return { text: v[lang] || v.en || '', en: false };
}

/** GitHub "new issue" link to report a wrong item. */
export const reportUrl = (id) => `${REPO}/issues/new?title=${encodeURIComponent(`Report: ${id}`)}&labels=report`;

/** Event kind label. */
export function eventKind(kind, lang) {
  const L = t(lang);
  const map = { conference: 'evConference', summit: 'evSummit', workshop: 'evWorkshop', meetup: 'evMeetup', hackathon: 'evHackathon', webinar: 'evWebinar', 'shared-task': 'evSharedTask' };
  return L[map[kind] || 'evOther'];
}

// Arabic names of the cities in the data. Other cities stay in Latin script.
const CITY_AR = { Dubai: 'دبي', 'Abu Dhabi': 'أبوظبي', Sharjah: 'الشارقة', Riyadh: 'الرياض', Jeddah: 'جدة', Dammam: 'الدمام', Cairo: 'القاهرة', Alexandria: 'الإسكندرية', Casablanca: 'الدار البيضاء', Rabat: 'الرباط', Doha: 'الدوحة', Kuwait: 'الكويت', Manama: 'المنامة', Muscat: 'مسقط', Amman: 'عمّان', Beirut: 'بيروت', Tunis: 'تونس', Athens: 'أثينا', Budapest: 'بودابست', Macau: 'ماكاو' };
export const cityName = (city, lang) => (lang === 'ar' && CITY_AR[city]) || city || '';

/** "Dubai, UAE", or "Online", plus the attendance mode for hybrid events. */
export function eventPlace(e, lang) {
  const L = t(lang);
  const sep = lang === 'ar' ? '، ' : ', ';
  if (e.attendance === 'online') return L.online;
  const city = cityName(e.city, lang);
  const country = e.country ? regionLabel(e.country, lang) : '';
  const where = [city, country !== city ? country : ''].filter(Boolean).join(sep);
  return e.attendance === 'hybrid' ? `${where} (${L.hybrid})` : where;
}

/** "2026-12-07 – 2026-12-11" or one date. */
export const eventDates = (e) => (e.ends && e.ends !== e.starts ? `${e.starts} – ${e.ends}` : e.starts);

const LANG_KEYS = { ar: 'langAr', en: 'langEn', fr: 'langFr' };
export const langName = (code, lang) => t(lang)[LANG_KEYS[code]] || code;

/** Community kind label (Luma, Meetup, GitHub, ...). */
export function communityKind(kind, lang) {
  const L = t(lang);
  return { luma: 'Luma', meetup: 'Meetup', github: 'GitHub', huggingface: 'Hugging Face', discord: 'Discord', telegram: 'Telegram', 'mailing-list': L.ckMailingList }[kind] || L.ckOther;
}

/** The "added to the directory" digest title, with correct Arabic number words. */
export function digestTitle(n, lang) {
  if (lang === 'en') return `${n} new resource${n === 1 ? '' : 's'} added to the directory`;
  if (n === 1) return 'أُضيف مورد جديد إلى الدليل';
  if (n === 2) return 'أُضيف موردان جديدان إلى الدليل';
  return `أُضيف ${n} ${n <= 10 ? 'موارد جديدة' : 'موردًا جديدًا'} إلى الدليل`;
}

let feedPromise;
/**
 * Everything the updates pages need:
 * { events, upcoming, past, communities, news, additions, digests, stream, newest, companyOf, entryOf }
 * stream = news + past events + directory digests, newest first (upcoming events are shown on top, apart).
 */
export function getFeed() {
  feedPromise ??= build();
  return feedPromise;
}

async function build() {
  const [{ events, communities, news }, cat] = await Promise.all([getUpdates(), getCatalog()]);
  const companyIds = new Set(cat.companies.map((c) => c.id));
  const entryById = new Map(cat.entries.map((e) => [e.id, e]));
  const companyOfItem = (x) => {
    if (x.company && companyIds.has(x.company)) return cat.companyById.get(x.company) || cat.companies.find((c) => c.id === x.company);
    const e = x.entry && entryById.get(x.entry);
    return e ? cat.companyOf(e) : null;
  };
  const entryOfItem = (x) => (x.entry && entryById.get(x.entry)) || null;
  const communityById = new Map(communities.map((c) => [c.id, c]));

  const upcoming = events.filter(isUpcoming).sort((a, b) => a.starts.localeCompare(b.starts) || a.id.localeCompare(b.id));
  const past = events.filter((e) => !isUpcoming(e)).sort((a, b) => b.starts.localeCompare(a.starts) || a.id.localeCompare(b.id));
  const sortedNews = [...news].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const additions = [...cat.entries].sort((a, b) => String(b.added).localeCompare(String(a.added)) || Number(b.official) - Number(a.official) || a.name.localeCompare(b.name));
  // One digest per day: many entries can land on the same day (the first import added 83 at once).
  const byDay = new Map();
  for (const e of additions) {
    const d = String(e.added).slice(0, 10);
    if (!byDay.has(d)) byDay.set(d, []);
    byDay.get(d).push(e);
  }
  const digests = [...byDay].map(([date, list]) => ({ id: `added-${date}`, kind: 'directory', date, entries: list }));

  const stream = [
    ...sortedNews.map((n) => ({ kind: n.kind, date: n.date, item: n })),
    ...past.map((e) => ({ kind: 'event', date: e.starts, item: e })),
    ...digests.map((d) => ({ kind: 'directory', date: d.date, item: d })),
  ].sort((a, b) => b.date.localeCompare(a.date) || (a.kind === 'directory') - (b.kind === 'directory'));

  const dates = [...news.map((n) => n.checked || n.date), ...events.map((e) => e.checked), ...communities.map((c) => c.checked), ...digests.map((d) => d.date)].filter(Boolean).sort();
  return {
    events,
    upcoming,
    past,
    communities,
    news: sortedNews,
    additions,
    digests,
    stream,
    newest: dates.at(-1) || '',
    companyOf: companyOfItem,
    entryOf: entryOfItem,
    communityOf: (e) => (e.community && communityById.get(e.community)) || null,
    /** Latest news and events of one company (max n). */
    forCompany: (id, n = 3) => [
      ...sortedNews.filter((x) => companyOfItem(x)?.id === id).map((x) => ({ kind: x.kind, date: x.date, item: x })),
      ...events.filter((e) => e.company === id).map((e) => ({ kind: 'event', date: e.starts, item: e })),
    ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, n),
    /** Latest releases of one entry (max n). */
    forEntry: (id, n = 3) => sortedNews.filter((x) => x.entry === id).slice(0, n),
  };
}

/** Page path of a stream item (Arabic form). */
export function itemPath(row) {
  if (row.kind === 'event') return `/events/${row.item.id}/`;
  if (row.kind === 'directory') return '/directory/';
  return `/updates/${row.item.id}/`;
}

/** Kind label of a stream row. */
export function kindLabel(kind, lang) {
  const L = t(lang);
  return { release: L.kindRelease, 'company-update': L.kindCompany, event: L.kindEvent, directory: L.kindDirectory }[kind] || kind;
}

/** The RSS alternate link for a language. */
export const rssPath = (lang) => localePath(lang, '/updates.xml');
