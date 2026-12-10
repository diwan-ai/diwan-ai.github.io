// All the data the site needs, read once at build time.
//
// Rule: read the local sibling repos first (../diwan, ../agent-ready-index, ../.github).
// If a file is not there (for example in CI), fetch it from GitHub.
// Set DIWAN_REMOTE=1 to always use GitHub.
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// DIWAN_ROOT: the folder that holds the sibling repos (default: the parent folder).
// DIWAN_DATA_DIR: the diwan repo itself, for example a git worktree of it (default: <root>/diwan).
const ROOT = process.env.DIWAN_ROOT || join(process.cwd(), '..');
const DATA_DIR = process.env.DIWAN_DATA_DIR || '';
const FORCE_REMOTE = process.env.DIWAN_REMOTE === '1';
// DIWAN_DIR (optional): a different local folder for the diwan repo, e.g. a git worktree with unmerged data.
// Default: ../diwan next to this repo.
const DIWAN_DIR = process.env.DIWAN_DIR || DATA_DIR || join(ROOT, 'diwan');
const localPath = (local) => (local.startsWith('diwan/') ? join(DIWAN_DIR, local.slice('diwan/'.length)) : join(ROOT, local));
const RAW = 'https://raw.githubusercontent.com/diwan-ai';

// One place for every source: local path (from the parent folder) and remote URL.
const SOURCES = {
  index: ['diwan/index.json', `${RAW}/diwan/main/index.json`],
  taxonomy: ['diwan/taxonomy.json', `${RAW}/diwan/main/taxonomy.json`],
  manifesto_ar: ['.github/profile/MANIFESTO.ar.md', `${RAW}/.github/main/profile/MANIFESTO.ar.md`],
  manifesto_en: ['.github/profile/MANIFESTO.en.md', `${RAW}/.github/main/profile/MANIFESTO.en.md`],
  governance_ar: ['.github/GOVERNANCE.md', `${RAW}/.github/main/GOVERNANCE.md`],
  governance_en: ['.github/GOVERNANCE.en.md', `${RAW}/.github/main/GOVERNANCE.en.md`],
  readme_ar: ['diwan/README.md', `${RAW}/diwan/main/README.md`],
  readme_en: ['diwan/README.en.md', `${RAW}/diwan/main/README.en.md`],
  contributing_ar: ['diwan/CONTRIBUTING.md', `${RAW}/diwan/main/CONTRIBUTING.md`],
  contributing_en: ['diwan/CONTRIBUTING.en.md', `${RAW}/diwan/main/CONTRIBUTING.en.md`],
  ari_ar: ['agent-ready-index/README.md', `${RAW}/agent-ready-index/main/README.md`],
  ari_en: ['agent-ready-index/README.en.md', `${RAW}/agent-ready-index/main/README.en.md`],
  method_ar: ['agent-ready-index/METHOD.md', `${RAW}/agent-ready-index/main/METHOD.md`],
  method_en: ['agent-ready-index/METHOD.en.md', `${RAW}/agent-ready-index/main/METHOD.en.md`],
  targets: ['agent-ready-index/data/targets.yaml', `${RAW}/agent-ready-index/main/data/targets.yaml`],
};

// GitHub folder of each repo, used to fix relative links in the markdown texts.
export const REPO_BLOB = {
  diwan: 'https://github.com/diwan-ai/diwan/blob/main/',
  ari: 'https://github.com/diwan-ai/agent-ready-index/blob/main/',
  org: 'https://github.com/diwan-ai/.github/blob/main/',
};

const cache = new Map();

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'diwan-website-build' } });
  if (!res.ok) throw new Error(`Fetch failed ${res.status}: ${url}`);
  return res.text();
}

/** Read one source as text: local file first, else GitHub. */
export function getSource(key) {
  if (!cache.has(key)) {
    const [local, remote] = SOURCES[key];
    const path = localPath(local);
    const p = !FORCE_REMOTE && existsSync(path) ? readFile(path, 'utf8') : fetchText(remote);
    cache.set(key, p);
  }
  return cache.get(key);
}

/** The full directory file ({ count, entries }), as published by the diwan repo. */
export async function getIndex() {
  return JSON.parse(await getSource('index'));
}

// New entry fields (audience, industries, tasks, works_with, company, summary_plain) may be missing.
// We fill safe defaults, so the pages never break and empty groups are simply hidden.
const LIST_FIELDS = ['audience', 'industries', 'tasks', 'works_with', 'tags', 'regions'];
function normaliseEntry(e) {
  const out = { ...e };
  for (const f of LIST_FIELDS) out[f] = Array.isArray(e[f]) ? e[f] : [];
  out.company = typeof e.company === 'string' && e.company ? e.company : null;
  const sp = e.summary_plain;
  out.summary_plain = sp && (sp.ar || sp.en) ? { ar: sp.ar || sp.en, en: sp.en || sp.ar } : null;
  return out;
}

let entriesPromise;
/** All directory entries, sorted by type then name. */
export function getEntries() {
  entriesPromise ??= getIndex().then(({ entries }) =>
    entries.map(normaliseEntry).sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name)),
  );
  return entriesPromise;
}

const EMPTY_TAXONOMY = { audiences: [], industries: [], tasks: [], works_with: [] };
let taxonomyPromise;
/** The fixed lists (audiences, industries, tasks, works_with). index.json first, else taxonomy.json. Never throws. */
export function getTaxonomy() {
  taxonomyPromise ??= (async () => {
    const fromIndex = (await getIndex()).taxonomy;
    let tax = fromIndex;
    if (!tax) {
      try {
        tax = JSON.parse(await getSource('taxonomy'));
      } catch (err) {
        console.warn(`[data] No taxonomy loaded: ${err.message}`);
        tax = {};
      }
    }
    const out = {};
    for (const k of Object.keys(EMPTY_TAXONOMY)) out[k] = Array.isArray(tax[k]) ? tax[k].filter((x) => x && x.id) : [];
    return out;
  })();
  return taxonomyPromise;
}

/** Companies from index.json (may be empty until the data lands). */
export async function getCompanyList() {
  const { companies } = await getIndex();
  return Array.isArray(companies) ? companies.filter((c) => c && c.id) : [];
}

// ---------- Updates: events, communities, news (index.json `updates`; empty until the data lands) ----------

const text2 = (x) => ({ ar: x?.ar || '', en: x?.en || x?.ar || '' });
let updatesPromise;
/**
 * { events, communities, news } from index.json. Never throws. Robot items may have no Arabic yet:
 * `ar_missing` is true then, and the page shows the English text with a small tag.
 */
export function getUpdates() {
  updatesPromise ??= (async () => {
    const u = (await getIndex()).updates || {};
    const list = (k) => (Array.isArray(u[k]) ? u[k].filter((x) => x && x.id) : []);
    const fix = (x, field) => ({ ...x, [field]: text2(x[field]), summary: text2(x.summary), ar_missing: !x[field]?.ar || !x.summary?.ar });
    return {
      events: list('events').map((x) => fix(x, 'title')),
      communities: list('communities').map((x) => ({ cities: [], countries: [], languages: [], ...fix(x, 'name') })),
      news: list('news').map((x) => fix(x, 'title')),
    };
  })();
  return updatesPromise;
}

/** A markdown text, e.g. getText('manifesto', 'ar'). */
export function getText(name, lang) {
  return getSource(`${name}_${lang}`);
}

// ---------- Agent-Ready Index scans ----------

const SCAN_DIR_LOCAL = join(ROOT, 'agent-ready-index/data/scans');
const SCAN_API = 'https://api.github.com/repos/diwan-ai/agent-ready-index/contents/data/scans';

/** Grade from the score, using the bands in METHOD.md. */
export function gradeOf(score) {
  if (score >= 80) return 'ready';
  if (score >= 50) return 'way';
  if (score >= 20) return 'early';
  return 'notyet';
}

function normaliseScan(raw, file) {
  const rows = Array.isArray(raw) ? raw : raw.orgs || raw.results || raw.organisations || raw.organizations || raw.scores || [];
  const results = rows
    .map((r) => {
      const score = Number(r.score ?? r.total ?? r.points);
      return {
        name: r.name || r.organisation || r.organization || r.org,
        sector: r.sector || '',
        kind: r.kind || 'company',
        country: r.country || '',
        website: r.website || r.url || '',
        score,
        grade: gradeOf(score),
        evidence: r.evidence || r.evidence_url || '',
        developer_portal: r.developer_portal || '',
        level: r.level || null,
        items: Array.isArray(r.items) ? r.items : [],
        note: r.note || '',
        note_ar: r.note_ar || '',
      };
    })
    .filter((r) => r.name && Number.isFinite(r.score))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return { month: raw.month || raw.scan || file.replace(/\.json$/, ''), date: raw.date || '', file, results };
}

let scanPromise;
/** The latest scan, or null when no scan exists yet. Never invents scores. */
export function getLatestScan() {
  scanPromise ??= (async () => {
    try {
      if (!FORCE_REMOTE && existsSync(SCAN_DIR_LOCAL)) {
        const files = (await readdir(SCAN_DIR_LOCAL)).filter((f) => f.endsWith('.json')).sort();
        if (!files.length) return null;
        const file = files.at(-1);
        return normaliseScan(JSON.parse(await readFile(join(SCAN_DIR_LOCAL, file), 'utf8')), file);
      }
      if (!FORCE_REMOTE && existsSync(join(ROOT, 'agent-ready-index'))) return null; // local repo, no scans yet
      const res = await fetch(SCAN_API, { headers: { 'User-Agent': 'diwan-website-build' } });
      if (!res.ok) return null; // 404 = no scans folder yet
      const list = (await res.json()).filter((f) => f.name.endsWith('.json')).sort((a, b) => a.name.localeCompare(b.name));
      if (!list.length) return null;
      const last = list.at(-1);
      return normaliseScan(JSON.parse(await fetchText(last.download_url)), last.name);
    } catch (err) {
      console.warn(`[data] No scan loaded: ${err.message}`);
      return null;
    }
  })();
  return scanPromise;
}

/** Organisations planned for the first scan (data/targets.yaml). Names only, no scores. */
export async function getTargets() {
  try {
    const text = await getSource('targets');
    return text
      .split('\n')
      .map((l) => l.match(/^-\s*\{(.*)\}\s*$/))
      .filter(Boolean)
      .map(([, body]) => Object.fromEntries(body.split(',').map((kv) => kv.split(':').map((x) => x.trim()))))
      .filter((r) => r.name);
  } catch (err) {
    console.warn(`[data] No targets loaded: ${err.message}`);
    return [];
  }
}

// ---------- Country AI profiles (index.json `countries`; empty when the data has none) ----------

const t2 = (x) => ({ ar: x?.ar || x?.en || '', en: x?.en || x?.ar || '' });
const arr = (x) => (Array.isArray(x) ? x : []);
let countriesPromise;
/**
 * The 22 country profiles from index.json. Never throws. When index.json has no `countries`,
 * this is an empty list: then the country pages and the menu item are not built.
 */
export function getCountries() {
  countriesPromise ??= (async () => {
    const list = arr((await getIndex()).countries).filter((c) => c && /^[a-z]{2}$/.test(c.id || ''));
    return list.map((c) => ({
      id: c.id,
      code: c.id.toUpperCase(),
      name: t2(c.name),
      region: c.region || 'other',
      summary: t2(c.summary),
      strategy_status: c.strategy_status || 'none',
      strategy: arr(c.strategy).map((d) => ({ ...d, title: t2(d.title), publisher: t2(d.publisher), lang: arr(d.lang) })),
      authorities: arr(c.authorities).map((a) => ({ ...a, name: t2(a.name) })),
      laws: arr(c.laws).map((d) => ({ ...d, title: t2(d.title) })),
      national_models: arr(c.national_models).map((m) => ({ ...m, name: t2(m.name) })),
      open_data: c.open_data?.url ? { url: c.open_data.url, name: t2(c.open_data.name) } : null,
      initiatives: arr(c.initiatives).map((x) => ({ ...x, title: t2(x.title) })),
      sources_checked: c.sources_checked || '',
    }));
  })();
  return countriesPromise;
}
