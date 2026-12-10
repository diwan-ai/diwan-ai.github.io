// One shared list behind every way to browse: the 4 doors (audiences), industries, tasks,
// "works with" tools and companies. All pages read from here, so the counts match everywhere.
//
// Rules:
// - A group with 0 entries gets no page and no link (the caller filters with `count > 0`).
// - The new entry fields may still be missing. Then:
//   - a door uses the entry types that fit the audience (see DOOR_TYPES);
//   - an entry's company is found by its publisher name.
import { getEntries, getTaxonomy, getCompanyList, getLatestScan } from './data.js';

// Facet kinds: URL folder, entry field, taxonomy key.
export const FACETS = {
  industry: { path: 'industry', field: 'industries', key: 'industries' },
  task: { path: 'task', field: 'tasks', key: 'tasks' },
  'works-with': { path: 'works-with', field: 'works_with', key: 'works_with' },
};

// Entry types in the order that fits each audience. Used to sort a door page, and as a
// fallback when an entry has no `audience` yet.
export const DOOR_TYPES = {
  business: ['skill', 'plugin', 'mcp-server', 'api'],
  developer: ['package', 'api', 'mcp-server', 'skill', 'plugin'],
  researcher: ['model', 'dataset', 'benchmark', 'list', 'package'],
  leader: ['mcp-server', 'api', 'skill', 'plugin'],
};

/** A simple id from a name: "Tap Payments" -> "tap-payments", "e&" -> "e-and". */
export function slugify(name) {
  return String(name)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** A full URL from a value that may be a bare name ("SallaApp") or already a URL. */
const fullUrl = (v, base) => (!v ? '' : /^https?:\/\//.test(v) ? v : `${base}${String(v).replace(/^\/+/, '')}`);

const low = (s) => String(s || '').trim().toLowerCase();

/** Label of a taxonomy item in a language. */
export const label = (item, lang) => item?.[lang] || item?.en || item?.id || '';

/** Does this entry belong to the door of this audience? */
export function inDoor(e, audienceId) {
  if (e.audience.length) return e.audience.includes(audienceId);
  return (DOOR_TYPES[audienceId] || []).includes(e.type);
}

/** Sort for a door: official first, then the type order of the audience, then name. */
export function doorSort(audienceId) {
  const order = DOOR_TYPES[audienceId] || [];
  const rank = (t) => (order.includes(t) ? order.indexOf(t) : order.length);
  return (a, b) => Number(b.official) - Number(a.official) || rank(a.type) - rank(b.type) || a.name.localeCompare(b.name);
}

const officialFirst = (a, b) => Number(b.official) - Number(a.official) || a.name.localeCompare(b.name);

let catalogPromise;
/**
 * Everything the browse pages need, built once:
 * { entries, taxonomy, doors, facets: {industry, task, works-with}, companies, companyById, companyOf, scan }
 */
export function getCatalog() {
  catalogPromise ??= build();
  return catalogPromise;
}

async function build() {
  const [entries, taxonomy, list, scan] = await Promise.all([getEntries(), getTaxonomy(), getCompanyList(), getLatestScan()]);

  // ---- Companies: from index.json, plus scanned organisations that are not in the list. ----
  const companies = list.map((c) => ({
    id: c.id,
    name: { ar: c.name?.ar || c.name?.en || c.id, en: c.name?.en || c.name?.ar || c.id },
    website: c.website || '',
    country: c.country || '',
    github: fullUrl(c.github, 'https://github.com/'),
    huggingface: fullUrl(c.huggingface, 'https://huggingface.co/'),
    logo: c.logo || '',
    sector: c.sector || '',
    entries: [],
    scan: null,
  }));
  const findCompany = (name) => {
    const n = low(name);
    if (!n) return null;
    return companies.find((c) => c.id === slugify(name) || low(c.name.en) === n || low(c.name.ar) === n) || null;
  };
  for (const org of scan?.results || []) {
    let c = findCompany(org.name);
    if (!c) {
      c = {
        id: slugify(org.name),
        name: { ar: org.name, en: org.name },
        website: org.website,
        country: org.country,
        github: '',
        huggingface: '',
        logo: '',
        sector: org.sector,
        entries: [],
        scan: null,
      };
      companies.push(c);
    }
    c.scan = org;
    c.website ||= org.website;
    c.country ||= org.country;
    c.sector ||= org.sector;
  }
  const companyById = new Map(companies.map((c) => [c.id, c]));

  // ---- Link each entry to its company: the `company` field, else the publisher name. ----
  const companyOfId = new Map();
  for (const e of entries) {
    const c = (e.company && companyById.get(e.company)) || findCompany(e.publisher);
    if (c) {
      c.entries.push(e);
      companyOfId.set(e.id, c);
    }
  }
  for (const c of companies) c.entries.sort(officialFirst);
  const shownCompanies = companies
    .filter((c) => c.entries.length > 0 || c.scan)
    .sort((a, b) => b.entries.length - a.entries.length || (b.scan?.score ?? -1) - (a.scan?.score ?? -1) || a.name.en.localeCompare(b.name.en));

  // ---- Facets: each taxonomy item with its entries. ----
  const facets = {};
  for (const [kind, f] of Object.entries(FACETS)) {
    facets[kind] = taxonomy[f.key].map((item) => {
      const items = entries.filter((e) => e[f.field].includes(item.id)).sort(officialFirst);
      return { ...item, kind, items, count: items.length };
    });
  }

  // ---- Doors: always 4 (the founder's decision), even when a door has few entries. ----
  const doors = taxonomy.audiences.map((a) => {
    const items = entries.filter((e) => inDoor(e, a.id)).sort(doorSort(a.id));
    return { ...a, items, count: items.length };
  });

  return {
    entries,
    taxonomy,
    doors,
    facets,
    companies: shownCompanies,
    companyById,
    companyOf: (e) => companyOfId.get(e.id) || null,
    scan,
  };
}

/** Taxonomy items of one kind that have entries (the ones that get a page). */
export async function liveFacets(kind) {
  return (await getCatalog()).facets[kind].filter((f) => f.count > 0);
}

/** Path of a facet page in the Arabic (root) form, e.g. "/industry/ecommerce/". */
export const facetPath = (kind, id) => `/${FACETS[kind].path}/${id}/`;

/** Chips for one entry: { kind, id, ar, en, href } for each tag that has a page. */
export function entryChips(cat, e, kinds = ['industry', 'task', 'works-with']) {
  const out = [];
  for (const kind of kinds) {
    for (const id of e[FACETS[kind].field]) {
      const f = cat.facets[kind].find((x) => x.id === id);
      if (f && f.count > 0) out.push({ kind, id, ar: f.ar, en: f.en, href: facetPath(kind, id) });
    }
  }
  return out;
}

/** Door chips for one entry (only doors the entry is tagged with). */
export function entryDoors(cat, e) {
  return cat.doors.filter((d) => e.audience.includes(d.id));
}

/** Words for the directory search: labels in both languages for an entry's tags and company. */
export function searchWords(cat, e) {
  const words = [];
  for (const kind of Object.keys(FACETS)) {
    for (const id of e[FACETS[kind].field]) {
      const f = cat.taxonomy[FACETS[kind].key].find((x) => x.id === id);
      if (f) words.push(f.ar, f.en, id);
    }
  }
  for (const id of e.audience) {
    const d = cat.taxonomy.audiences.find((x) => x.id === id);
    if (d) words.push(d.ar, d.en);
  }
  const c = cat.companyOf(e);
  if (c) words.push(c.name.ar, c.name.en, c.id);
  return words;
}

/** The industry that matches a sector name ("e-commerce" and "ecommerce" both match "ecommerce"), or null. */
export function sectorIndustry(cat, sector) {
  const flat = (x) => String(x || '').toLowerCase().replace(/[^a-z]/g, '');
  return (sector && cat.facets.industry.find((f) => flat(f.id) === flat(sector))) || null;
}

/** A sector as a label in the language (the industry label when it matches, else the raw text). */
export function sectorLabel(cat, sector, lang) {
  return sectorIndustry(cat, sector)?.[lang] || sector || '';
}
