// Plain text and markdown files for AI agents: llms.txt, llms-full.txt and the .md twins of key pages.
import { getEntries, getText, getLatestScan, getCountries, REPO_BLOB } from './data.js';
import { cleanDoc, sections } from './md.js';
import { SITE, REPO, GITHUB, t, localePath, typeLabel, typeOne, regionLabel, countByType, editUrl, fmtDate } from './i18n.js';
import { FACT, FAQ, FACT_TITLE, entryLead } from './content.js';
import { getCatalog, facetPath } from './catalog.js';
import { ariItem } from './i18n.js';
import { getFeed, txt, eventDates, eventKind, eventPlace, kindLabel, digestTitle, communityKind, langName, cityName, TODAY } from './updates.js';

/** "1 entry", "2 entries": the right English word for a count. */
const nEntries = (n) => `${n} ${n === 1 ? 'entry' : 'entries'}`;

const abs = (p) => `${SITE}${p}`;

function entryMd(e, lang) {
  const L = t(lang);
  const sep = lang === 'ar' ? '، ' : ', ';
  const lines = [
    `### ${e.name}`,
    '',
    `${entryLead(e, lang)} ${e.summary[lang]}`,
    '',
    `- ${L.type}: ${typeOne(e.type, lang)}`,
    `- ${L.publisher}: ${e.publisher}`,
    `- ${L.status}: ${e.official ? L.official : L.community}${e.official && e.official_evidence ? ` (${L.evidence}: ${e.official_evidence})` : ''}`,
    `- ${L.regions}: ${e.regions.map((r) => regionLabel(r, lang)).join(sep)}`,
  ];
  if (e.tags.length) lines.push(`- ${L.tags}: ${e.tags.join(', ')}`);
  if (e.license) lines.push(`- ${L.license}: ${e.license}`);
  if (e.summary_plain) lines.splice(2, 1, `${entryLead(e, lang)} ${e.summary_plain[lang]}`, '', `${L.techSummary}: ${e.summary[lang]}`);
  lines.push(`- ${L.website}: ${e.url}`);
  if (e.repo) lines.push(`- ${L.repo}: https://github.com/${e.repo}`);
  lines.push(`- ${L.lastChecked}: ${fmtDate(e.last_checked)}`);
  lines.push(`- ${lang === 'ar' ? 'الصفحة' : 'Page'}: ${abs(localePath(lang, `/entry/${e.id}/`))}`);
  lines.push(`- ${L.editOnGithub}: ${editUrl(e)}`);
  return lines.join('\n');
}

export async function llmsTxt() {
  const entries = await getEntries();
  const cat = await getCatalog();
  const live = (k) => cat.facets[k].filter((f) => f.count > 0);
  const industries = live('industry');
  const tasks = live('task');
  const tools = live('works-with');
  const types = countByType(entries);
  const feed = await getFeed();
  const updLines = [
    ...(feed.upcoming.length ? ['## Upcoming events', '', ...feed.upcoming.map((e) => `- ${eventDates(e)}: [${e.title.en}](${abs(`/en/events/${e.id}/`)}) (${eventPlace(e, 'en')})`), ''] : []),
    ...(feed.news.length ? ['## Latest releases and company updates', '', ...feed.news.slice(0, 15).map((n) => `- ${n.date}: [${n.title.en}](${abs(`/en/updates/${n.id}/`)})`), ''] : []),
  ];
  const upd = updLines.length ? `${updLines.join('\n')}\n` : '';
  const countries = await getCountries();
  return `# Diwan

> ${FACT.en}

Diwan is Arabic first. Every page exists in Arabic (at /) and in English (at /en/). Arabic note: الموقع بالعربية أولًا، وكل صفحة متاحة بالعربية على / وبالإنجليزية على /en/.

Entries in the directory right now: ${entries.length} (the number grows; read /index.json for the live list).

## Key pages (markdown)

- [About Diwan](${abs('/en/about.md')}): what Diwan is, why it exists, licences and how to contribute
- [FAQ](${abs('/en/faq.md')}): short answers about Diwan, the official label, the Agent-Ready Index and the MCP server
- [Directory](${abs('/en/directory.md')}): every entry, grouped by type, with links
- [Agent-Ready Index](${abs('/en/agent-ready-index.md')}): what the index is, the scoring method and the latest scores
- [Industries hub](${abs('/en/industry/')}) ([markdown](${abs('/en/industry.md')})): every industry and every task, with counts
- [Companies hub](${abs('/en/company/')}) ([markdown](${abs('/en/company.md')})): every company with its resources and Agent-Ready score
- [Tasks hub](${abs('/en/task/')}): every task, with counts
- [Tools hub](${abs('/en/works-with/')}): resources by the AI tool they work with
- [Updates](${abs('/en/updates/')}) ([markdown](${abs('/en/updates.md')}), [RSS](${abs('/en/updates.xml')})): new releases, company updates and events about AI agents and LLMs, collected every day from trusted sources
- [Events](${abs('/en/events/')}) ([markdown](${abs('/en/events.md')}), [iCal](${abs('/events.ics')})): upcoming and past AI agent events in the region or for Arabic
- [Communities](${abs('/en/communities/')}) ([markdown](${abs('/en/communities.md')})): active AI agent and LLM builder communities in the region
${countries.length ? `- [Countries](${abs('/en/country/')}) ([markdown](${abs('/en/country.md')})): AI profiles of the ${countries.length} Arab League countries: national strategy, authorities, laws and national models, each fact with an official source (no ranking)\n` : ''}
## Arabic versions (markdown)

- [عن ديوان](${abs('/about.md')})
- [الأسئلة الشائعة](${abs('/faq.md')})
- [الدليل](${abs('/directory.md')})
- [مؤشر الجاهزية للوكلاء](${abs('/agent-ready-index.md')})
- [القطاعات والمهام](${abs('/industry.md')})
- [الشركات](${abs('/company.md')})
- [المستجدات](${abs('/updates.md')}) ([RSS](${abs('/updates.xml')}))
- [الفعاليات](${abs('/events.md')})
- [المجتمعات](${abs('/communities.md')})
${countries.length ? `- [الدول](${abs('/country.md')})\n` : ''}
## Data

- [index.json](${abs('/index.json')}): the full directory as JSON (same data as the diwan repo)
- [llms-full.txt](${abs('/llms-full.txt')}): every entry as plain markdown, in English and Arabic
- [Sitemap](${abs('/sitemap-index.xml')})

## By audience (the 4 doors)

${cat.doors.map((d) => `- [${d.en}](${abs(`/en/for/${d.id}/`)}) ([markdown](${abs(`/en/for/${d.id}.md`)})): ${d.desc_en || ''} ${nEntries(d.count)}`).join('\n')}

${industries.length ? `## By industry\n\n${industries.map((f) => `- [${f.en}](${abs(`/en${facetPath('industry', f.id)}`)}): ${nEntries(f.count)}`).join('\n')}\n\n` : ''}${tasks.length ? `## By task\n\n${tasks.map((f) => `- [${f.en}](${abs(`/en${facetPath('task', f.id)}`)}): ${nEntries(f.count)}`).join('\n')}\n\n` : ''}${tools.length ? `## By tool (works with)\n\n${tools.map((f) => `- [${f.en}](${abs(`/en${facetPath('works-with', f.id)}`)}): ${nEntries(f.count)}`).join('\n')}\n\n` : ''}## Companies

${cat.companies.map((c) => `- [${c.name.en}](${abs(`/en/company/${c.id}/`)}): ${nEntries(c.entries.length)}${c.scan ? `, Agent-Ready score ${c.scan.score}/100` : ''}`).join('\n')}

${countries.length ? `## Country AI profiles\n\nFacts only, each with an official source link. No country score or ranking.\n\n${countries.map((c) => `- [${c.name.en}](${abs(`/en/country/${c.id}/`)}) ([markdown](${abs(`/en/country/${c.id}.md`)})): ${c.summary.en}`).join('\n')}\n\n` : ''}${upd}## Directory by type

${types.map((ty) => `- [${ty.en}](${abs(`/en/type/${ty.id}/`)}): ${nEntries(ty.count)}`).join('\n')}

## Source

- [diwan-ai on GitHub](${GITHUB}): the organisation
- [diwan-ai/diwan](${REPO}): the directory data (YAML entries, CC0) and the MCP server
- [diwan-ai/agent-ready-index](https://github.com/diwan-ai/agent-ready-index): the Agent-Ready Index method and data

## Optional

- [Manifesto](${abs('/en/manifesto/')})
- [Governance](${abs('/en/governance/')})
`;
}

export async function llmsFullTxt() {
  const entries = await getEntries();
  const out = [
    '# Diwan: all directory entries',
    '',
    `> ${FACT.en}`,
    '',
    `> ${FACT.ar}`,
    '',
    `Entries: ${entries.length}. Source: ${REPO}. Data licence: CC0. Each entry is shown in English, then in Arabic.`,
    '',
  ];
  for (const ty of countByType(entries)) {
    out.push(`## ${ty.en} / ${ty.ar}`, '');
    for (const e of entries.filter((x) => x.type === ty.id)) {
      out.push(entryMd(e, 'en'), '', entryMd(e, 'ar').replace(/^### .*\n/, ''), '');
    }
  }
  // The updates section: events, news and communities, in English then Arabic.
  const feed = await getFeed();
  if (feed.events.length || feed.news.length || feed.communities.length) {
    out.push('## Updates / المستجدات', '');
    out.push((await updatesMd('en')).replace(/^# .*\n/, '').replace(/^## /gm, '### '), '');
    out.push((await updatesMd('ar')).replace(/^# .*\n/, '').replace(/^## /gm, '### '), '');
    out.push('## Communities / المجتمعات', '');
    out.push((await communitiesMd('en')).replace(/^# .*\n/, '').replace(/^## /gm, '### '), '');
  }
  // Country AI profiles, in English then Arabic.
  const countries = await getCountries();
  if (countries.length) {
    out.push('## Country AI profiles / الذكاء الاصطناعي في الدول العربية', '', 'Facts only, each with an official source link. No country score or ranking.', '');
    for (const c of countries) {
      out.push((await countryMd(c.id, 'en')).replace(/^## /gm, '#### ').replace(/^# /, '### '), '');
      out.push((await countryMd(c.id, 'ar')).replace(/^## /gm, '#### ').replace(/^# /, '### '), '');
    }
  }
  return out.join('\n');
}

export async function directoryMd(lang) {
  const entries = await getEntries();
  const L = t(lang);
  const readme = cleanDoc(await getText('readme', lang), REPO_BLOB.diwan);
  const out = [`# ${lang === 'ar' ? 'دليل ديوان' : 'The Diwan directory'}`, '', sections(readme.body).intro, '', `${L.entriesCount}: ${entries.length}`, ''];
  for (const ty of countByType(entries)) {
    out.push(`## ${typeLabel(ty.id, lang)} (${ty.count})`, '');
    for (const e of entries.filter((x) => x.type === ty.id)) out.push(entryMd(e, lang), '');
  }
  return out.join('\n');
}

export async function faqMd(lang) {
  const title = lang === 'ar' ? 'الأسئلة الشائعة عن ديوان' : 'Diwan: frequently asked questions';
  const out = [`# ${title}`, '', `**${FACT_TITLE[lang]}:** ${FACT[lang]}`, ''];
  for (const it of FAQ[lang]) out.push(`## ${it.q}`, '', it.a, '');
  return out.join('\n');
}

export async function aboutMd(lang) {
  const readme = cleanDoc(await getText('readme', lang), REPO_BLOB.diwan);
  const contributing = cleanDoc(await getText('contributing', lang), REPO_BLOB.diwan);
  return [`# ${readme.title}`, '', `**${FACT_TITLE[lang]}:** ${FACT[lang]}`, '', readme.body, '', `# ${contributing.title}`, '', contributing.body, ''].join('\n');
}

export async function indexMd(lang) {
  const L = t(lang);
  const readme = cleanDoc(await getText('ari', lang), REPO_BLOB.ari);
  const method = cleanDoc(await getText('method', lang), REPO_BLOB.ari);
  const scan = await getLatestScan();
  const out = [`# ${readme.title}`, '', readme.body, '', `# ${method.title}`, '', method.body, '', `# ${L.scores}`, ''];
  if (!scan) out.push(L.scanComing, '');
  else {
    out.push(`${L.scanOf}: ${scan.month}`, '', `| ${L.org} | ${L.sector} | ${L.country} | ${L.score} | ${L.grade} |`, '|---|---|---|---|---|');
    for (const r of scan.results) out.push(`| ${r.name} | ${r.sector} | ${r.country} | ${r.score} | ${L.grades[r.grade]} |`);
    out.push('');
  }
  return out.join('\n');
}

/** Markdown twin of a door page (/for/<audience>/). */
export async function doorMd(audience, lang) {
  const L = t(lang);
  const cat = await getCatalog();
  const d = cat.doors.find((x) => x.id === audience);
  const out = [`# ${d[lang]}`, '', d[`desc_${lang}`] || '', '', `${L.entriesCount}: ${d.items.length}`, ''];
  if (audience === 'leader') {
    const scan = cat.scan;
    out.push(`## ${L.index}`, '');
    if (!scan) out.push(L.scanComing, '');
    else {
      const rs = scan.results;
      const avg = rs.length ? Math.round(rs.reduce((s, r) => s + r.score, 0) / rs.length) : 0;
      out.push(`${L.scanOf}: ${scan.month}. ${L.scanned}: ${rs.length}. ${L.average}: ${avg}/100.`, '');
      out.push(`| ${L.org} | ${L.country} | ${L.score} | ${L.grade} |`, '|---|---|---|---|');
      for (const r of rs) {
        const c = cat.companies.find((x) => x.scan === r);
        const name = c ? `[${c.name[lang]}](${abs(localePath(lang, `/company/${c.id}/`))})` : r.name;
        out.push(`| ${name} | ${regionLabel(r.country, lang)} | ${r.score} | ${L.grades[r.grade]} |`);
      }
      out.push('', `## ${L.howToImprove}`, '');
      const ids = [...new Set(rs.flatMap((r) => r.items.map((i) => i.id)))];
      for (const id of ids) out.push(`- **${ariItem(id)[lang]}:** ${ariItem(id)[`fix_${lang}`]}`);
      out.push('');
    }
  }
  if (d.items.length) {
    out.push(`## ${audience === 'leader' ? L.forLeaders : L.entries}`, '');
    for (const e of d.items) out.push(entryMd(e, lang), '');
  }
  return out.join('\n');
}

/** Markdown twin of the industries hub: every industry and every task with counts and links. */
export async function industriesMd(lang) {
  const cat = await getCatalog();
  const L = t(lang);
  const live = (k) => cat.facets[k].filter((f) => f.count > 0).sort((a, b) => Number(a.id === 'general') - Number(b.id === 'general') || b.count - a.count);
  const line = (f) => `- [${f[lang]}](${abs(localePath(lang, facetPath(f.kind, f.id)))}): ${f.count} ${f.count === 1 ? L.entryWord : L.entriesWord}`;
  return [
    `# ${L.industriesHubTitle}`,
    '',
    L.industriesHubLead,
    '',
    `## ${L.industries}`,
    '',
    ...live('industry').map(line),
    '',
    `## ${L.tasks}`,
    '',
    ...live('task').map(line),
    '',
    `## ${L.worksWith}`,
    '',
    ...live('works-with').map(line),
    '',
  ].join('\n');
}

/** Markdown twin of the companies hub. */
export async function companiesMd(lang) {
  const cat = await getCatalog();
  const L = t(lang);
  return [
    `# ${L.companiesHubTitle}`,
    '',
    L.companiesHubLead,
    '',
    ...cat.companies.map((c) => {
      const bits = [c.country && regionLabel(c.country, lang), `${c.entries.length} ${c.entries.length === 1 ? L.ofEntry : L.ofEntries}`];
      if (c.scan) bits.push(`${L.agentReady}: ${c.scan.score}/100`);
      return `- [${c.name[lang]}](${abs(localePath(lang, `/company/${c.id}/`))}): ${bits.filter(Boolean).join(' · ')}`;
    }),
    '',
  ].join('\n');
}

// ---------- Updates section: markdown twins ----------

/** One news, event or digest line in markdown. */
function updateLine(row, lang, feed) {
  const L = t(lang);
  const it = row.item;
  if (row.kind === 'directory') {
    return `- ${row.date} · ${kindLabel('directory', lang)}: ${digestTitle(it.entries.length, lang)}: ${it.entries.map((e) => `[${e.name}](${abs(localePath(lang, `/entry/${e.id}/`))})`).join(', ')}`;
  }
  const title = txt(it, 'title', lang).text;
  const sum = txt(it, 'summary', lang).text;
  if (row.kind === 'event') {
    return `- ${eventDates(it)} · ${eventKind(it.kind, lang)} · ${eventPlace(it, lang)}: [${title}](${abs(localePath(lang, `/events/${it.id}/`))}). ${sum} ${L.eventSite}: ${it.url}`;
  }
  const c = feed.companyOf(it);
  return `- ${row.date} · ${kindLabel(row.kind, lang)}${c ? ` · ${c.name[lang]}` : ''}: [${title}](${abs(localePath(lang, `/updates/${it.id}/`))}). ${sum} ${L.sourceOf}: ${it.url}`;
}

export async function updatesMd(lang) {
  const L = t(lang);
  const feed = await getFeed();
  const out = [`# ${L.updatesHubTitle}`, '', L.updatesLead, '', L.updatesRule, '', `${L.lastUpdated}: ${feed.newest}`, ''];
  out.push(`- RSS: ${abs(localePath(lang, '/updates.xml'))}`, `- iCal: ${abs('/events.ics')}`, `- ${L.events}: ${abs(localePath(lang, '/events.md'))}`, `- ${L.communities}: ${abs(localePath(lang, '/communities.md'))}`, '');
  out.push(`## ${L.upcomingEvents}`, '');
  out.push(...(feed.upcoming.length ? feed.upcoming.map((e) => updateLine({ kind: 'event', date: e.starts, item: e }, lang, feed)) : [L.noUpcoming]), '');
  out.push(`## ${L.latestUpdates}`, '');
  out.push(...feed.stream.map((r) => updateLine(r, lang, feed)), '');
  return out.join('\n');
}

export async function eventsMd(lang) {
  const L = t(lang);
  const feed = await getFeed();
  const out = [`# ${L.eventsHubTitle}`, '', L.eventsLead, '', `- iCal: ${abs('/events.ics')}`, ''];
  out.push(`## ${L.upcomingEvents}`, '', ...(feed.upcoming.length ? feed.upcoming.map((e) => updateLine({ kind: 'event', date: e.starts, item: e }, lang, feed)) : [L.noUpcoming]), '');
  if (feed.past.length) out.push(`## ${L.pastEvents}`, '', ...feed.past.map((e) => updateLine({ kind: 'event', date: e.starts, item: e }, lang, feed)), '');
  return out.join('\n');
}

export async function communitiesMd(lang) {
  const L = t(lang);
  const feed = await getFeed();
  const sep = lang === 'ar' ? '، ' : ', ';
  const out = [`# ${L.communitiesHubTitle}`, '', L.communitiesLead, ''];
  for (const c of feed.communities) {
    const where = [c.cities.map((x) => cityName(x, lang)).join(sep), c.countries.map((x) => regionLabel(x, lang)).join(sep)].filter(Boolean).join(' · ') || L.onlineGroups;
    out.push(`## ${txt(c, 'name', lang).text}`, '', txt(c, 'summary', lang).text, '');
    out.push(`- ${L.place}: ${where}`, `- ${L.type}: ${communityKind(c.kind, lang)}`, `- ${L.languages}: ${c.languages.map((x) => langName(x, lang)).join(sep)}`, `- ${L.website}: ${c.url}`);
    if (c.activity_date) out.push(`- ${c.activity_date > TODAY ? L.nextActivity : L.lastActivity}: ${c.activity_date}${c.activity_url ? ` (${c.activity_url})` : ''}`);
    if (c.status === 'inactive') out.push(`- ${L.status}: ${L.inactive}`);
    out.push('');
  }
  return out.join('\n');
}

// ---------- Country AI profiles: markdown twins ----------

/** Markdown twin of the countries hub. Short text when the data has no countries. */
export async function countriesMd(lang) {
  const { getCountryData, CW, regionGroupLabel, byName, newestChecked } = await import('./countries.js');
  const W = CW[lang];
  const data = await getCountryData();
  const out = [`# ${W.hubTitle}`, '', W.hubLead, ''];
  if (!data.list.length) return [...out, lang === 'ar' ? 'لا توجد ملفات دول بعد.' : 'No country profiles yet.', ''].join('\n');
  out.push(`${W.lastChecked}: ${newestChecked(data.list)}`, '');
  for (const g of data.groups) {
    out.push(`## ${regionGroupLabel(g.id, lang)}`, '');
    for (const c of [...g.list].sort(byName(lang))) {
      out.push(`- [${c.name[lang]}](${abs(localePath(lang, `/country/${c.id}/`))}) ([markdown](${abs(localePath(lang, `/country/${c.id}.md`))})): ${W.status[c.strategy_status]} · ${W.authCount(c.authorities.length)} · ${W.coCount(c.companies.length)}`);
    }
    out.push('');
  }
  return out.join('\n');
}

/** Markdown twin of one country page: every fact with its source link. */
export async function countryMd(id, lang) {
  const { getCountryData, CW, regionGroupLabel } = await import('./countries.js');
  const L = t(lang);
  const W = CW[lang];
  const c = (await getCountryData()).byId.get(id);
  const sep = lang === 'ar' ? '، ' : ', ';
  const o = lang === 'ar' ? 'en' : 'ar';
  const y = (v) => (v ? String(v) : W.yearUnknown);
  const out = [`# ${c.name[lang]} (${c.name[o]})`, '', c.summary[lang], ''];
  out.push(`- ${W.region}: ${regionGroupLabel(c.region, lang)}`, `- ${W.strategy}: ${W.status[c.strategy_status]}`, `- ${W.lastChecked}: ${c.sources_checked}`, `- ${lang === 'ar' ? 'الصفحة' : 'Page'}: ${abs(localePath(lang, `/country/${c.id}/`))}`, '');
  out.push(`## ${W.strategy}`, '');
  if (!c.strategy.length) out.push(W.noStrategy(c.sources_checked), '');
  else {
    if (c.strategy_status === 'announced') out.push(W.noStrategyText(c.sources_checked), '');
    for (const d of c.strategy) out.push(`- [${d.title[lang]}](${d.url}) · ${y(d.year)} · ${W.publisher}: ${d.publisher[lang]}${d.lang.length ? ` · ${W.langs}: ${d.lang.map((x) => langName(x, lang)).join(sep)}` : ''}`);
    out.push('');
  }
  if (c.authorities.length) out.push(`## ${W.authorities}`, '', ...c.authorities.map((a) => `- [${a.name[lang]}](${a.url}) · ${W.role[a.role] || W.role.other}`), '');
  if (c.laws.length) out.push(`## ${W.laws}`, '', ...c.laws.map((d) => `- [${d.title[lang]}](${d.url}) · ${W.kind[d.kind] || W.kind.other} · ${y(d.year)}`), '');
  if (c.national_models.length) out.push(`## ${W.models}`, '', ...c.national_models.map((m) => `- [${m.name[lang]}](${m.url})${m.entry ? ` · ${W.inDiwan}: ${abs(localePath(lang, `/entry/${m.entry}/`))}` : ''}`), '');
  if (c.open_data) out.push(`## ${W.openData}`, '', `- [${c.open_data.name[lang]}](${c.open_data.url})`, '');
  if (c.initiatives.length) out.push(`## ${W.initiatives}`, '', ...c.initiatives.map((x) => `- [${x.title[lang]}](${x.url})`), '');
  if (c.companies.length) out.push(`## ${W.companies}`, '', ...c.companies.map((x) => `- [${x.name[lang]}](${abs(localePath(lang, `/company/${x.id}/`))})${x.scan ? ` · ${L.agentReady}: ${x.scan.score}/100` : ''}`), '');
  if (c.entries.length) out.push(`## ${W.entries}`, '', ...c.entries.map((e) => `- [${e.name}](${abs(localePath(lang, `/entry/${e.id}/`))}): ${e.summary[lang]}`), '');
  if (c.events.length) out.push(`## ${W.events}`, '', ...c.events.map((e) => `- ${eventDates(e)}: [${txt(e, 'title', lang).text}](${abs(localePath(lang, `/events/${e.id}/`))})`), '');
  if (c.communities.length) out.push(`## ${W.communities}`, '', ...c.communities.map((x) => `- [${txt(x, 'name', lang).text}](${x.url})`), '');
  return out.join('\n');
}
