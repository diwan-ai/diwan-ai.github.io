// Feeds for the updates section: RSS 2.0 (/updates.xml in Arabic, /en/updates.xml in English) and iCal
// (/events.ics with all upcoming events, /events/<id>.ics for one event).
import { SITE, t, localePath, absUrl } from './i18n.js';
import { getFeed, txt, eventPlace, kindLabel, digestTitle, isUpcoming } from './updates.js';

const xml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rfc822 = (d) => new Date(`${String(d).slice(0, 10)}T00:00:00Z`).toUTCString();

/** RSS 2.0 with the last 50 items, newest first. */
export async function rssFeed(lang) {
  const L = t(lang);
  const feed = await getFeed();
  const rows = [
    ...feed.news.map((n) => ({ kind: n.kind, pub: n.date, path: `/updates/${n.id}/`, title: txt(n, 'title', lang).text, text: txt(n, 'summary', lang).text, source: n.url })),
    ...feed.events.map((e) => ({ kind: 'event', pub: isUpcoming(e) ? e.checked || e.starts : e.starts, path: `/events/${e.id}/`, title: `${txt(e, 'title', lang).text} (${e.starts}${e.ends ? ` – ${e.ends}` : ''})`, text: `${eventPlace(e, lang)}. ${txt(e, 'summary', lang).text}`, source: e.url })),
    ...feed.digests.map((d) => ({ kind: 'directory', pub: d.date, path: '/directory/', title: digestTitle(d.entries.length, lang), text: d.entries.slice(0, 12).map((e) => e.name).join(lang === 'ar' ? '، ' : ', '), source: '' , guid: `added-${d.date}` })),
  ].sort((a, b) => String(b.pub).localeCompare(String(a.pub))).slice(0, 50);
  const self = absUrl(localePath(lang, '/updates.xml'));
  const items = rows.map((r) => {
    const link = absUrl(localePath(lang, r.path));
    const guid = r.guid ? `${link}#${r.guid}` : link;
    return `    <item>
      <title>${xml(r.title)}</title>
      <link>${xml(link)}</link>
      <guid isPermaLink="${r.guid ? 'false' : 'true'}">${xml(guid)}</guid>
      <pubDate>${rfc822(r.pub)}</pubDate>
      <category>${xml(kindLabel(r.kind, lang))}</category>
      <description>${xml(r.text)}${r.source ? xml(` ${L.sourceOf}: ${r.source}`) : ''}</description>
    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(`${L.siteName}: ${L.updates}`)}</title>
    <link>${xml(absUrl(localePath(lang, '/updates/')))}</link>
    <atom:link href="${xml(self)}" rel="self" type="application/rss+xml" />
    <description>${xml(L.updatesLead)}</description>
    <language>${lang}</language>
    <lastBuildDate>${rfc822(feed.newest || new Date().toISOString())}</lastBuildDate>
    <image><url>${SITE}/img/logo-180.png</url><title>${xml(`${L.siteName}: ${L.updates}`)}</title><link>${xml(absUrl(localePath(lang, '/updates/')))}</link></image>
${items.join('\n')}
  </channel>
</rss>
`;
}

// ---------- iCal ----------

const icsText = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
const ymd = (d) => String(d).slice(0, 10).replace(/-/g, '');
const nextDay = (d) => {
  const x = new Date(`${String(d).slice(0, 10)}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + 1);
  return x.toISOString().slice(0, 10);
};
/** Fold lines at 75 bytes (RFC 5545), without cutting a UTF-8 character. */
function fold(line) {
  const out = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

/** iCal text: every upcoming event, or one event when id is given (past or upcoming). */
export async function icsFeed(id) {
  const feed = await getFeed();
  const list = id ? feed.events.filter((e) => e.id === id) : feed.upcoming;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Diwan//diwan-ai.github.io events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsText(id ? 'Diwan event' : 'Diwan: Arabic and MENA AI agent events / فعاليات ديوان')}`,
    'X-WR-TIMEZONE:UTC',
    'REFRESH-INTERVAL;VALUE=DURATION:PT12H',
  ];
  for (const e of list) {
    const page = absUrl(`/events/${e.id}/`);
    const desc = [e.summary.en, e.summary.ar, `${e.url}`, `Diwan: ${page}`].filter(Boolean).join('\n\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.id}@diwan-ai.github.io`,
      `DTSTAMP:${ymd(e.checked || e.starts)}T000000Z`,
      `DTSTART;VALUE=DATE:${ymd(e.starts)}`,
      `DTEND;VALUE=DATE:${ymd(nextDay(e.ends || e.starts))}`,
      `SUMMARY:${icsText(e.title.en)}`,
      `DESCRIPTION:${icsText(desc)}`,
      `LOCATION:${icsText(eventPlace(e, 'en'))}`,
      `URL:${e.url}`,
      'STATUS:CONFIRMED',
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
