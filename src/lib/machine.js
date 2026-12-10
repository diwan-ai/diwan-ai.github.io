// Plain text and markdown files for AI agents: llms.txt, llms-full.txt and the .md twins of key pages.
import { getEntries, getText, getLatestScan, REPO_BLOB } from './data.js';
import { cleanDoc, sections } from './md.js';
import { SITE, REPO, GITHUB, t, localePath, typeLabel, typeOne, regionLabel, countByType, editUrl, fmtDate } from './i18n.js';
import { FACT, FAQ, FACT_TITLE, entryLead } from './content.js';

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
  lines.push(`- ${L.website}: ${e.url}`);
  if (e.repo) lines.push(`- ${L.repo}: https://github.com/${e.repo}`);
  lines.push(`- ${L.lastChecked}: ${fmtDate(e.last_checked)}`);
  lines.push(`- ${lang === 'ar' ? 'الصفحة' : 'Page'}: ${abs(localePath(lang, `/entry/${e.id}/`))}`);
  lines.push(`- ${L.editOnGithub}: ${editUrl(e)}`);
  return lines.join('\n');
}

export async function llmsTxt() {
  const entries = await getEntries();
  const types = countByType(entries);
  return `# Diwan

> ${FACT.en}

Diwan is Arabic first. Every page exists in Arabic (at /) and in English (at /en/). Arabic note: الموقع بالعربية أولًا، وكل صفحة متاحة بالعربية على / وبالإنجليزية على /en/.

Entries in the directory right now: ${entries.length} (the number grows; read /index.json for the live list).

## Key pages (markdown)

- [About Diwan](${abs('/en/about.md')}): what Diwan is, why it exists, licences and how to contribute
- [FAQ](${abs('/en/faq.md')}): short answers about Diwan, the official label, the Agent-Ready Index and the MCP server
- [Directory](${abs('/en/directory.md')}): every entry, grouped by type, with links
- [Agent-Ready Index](${abs('/en/agent-ready-index.md')}): what the index is, the scoring method and the latest scores

## Arabic versions (markdown)

- [عن ديوان](${abs('/about.md')})
- [الأسئلة الشائعة](${abs('/faq.md')})
- [الدليل](${abs('/directory.md')})
- [مؤشر الجاهزية للوكلاء](${abs('/agent-ready-index.md')})

## Data

- [index.json](${abs('/index.json')}): the full directory as JSON (same data as the diwan repo)
- [llms-full.txt](${abs('/llms-full.txt')}): every entry as plain markdown, in English and Arabic
- [Sitemap](${abs('/sitemap-index.xml')})

## Directory by type

${types.map((ty) => `- [${ty.en}](${abs(`/en/type/${ty.id}/`)}): ${ty.count} entries`).join('\n')}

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
