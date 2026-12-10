// JSON-LD (structured data) builders. Search engines and AI tools read these.
import { FACT } from './content.js';
import { SITE, GITHUB, absUrl, localePath, typeOne, typeLabel, regionLabel, t } from './i18n.js';

export const ORG_ID = `${SITE}/#organization`;
export const SITE_ID = `${SITE}/#website`;

export function organization(lang) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: 'Diwan',
    alternateName: 'ديوان',
    url: absUrl(localePath(lang, '/')),
    logo: absUrl('/img/logo.png'),
    description: FACT[lang],
    sameAs: [GITHUB],
  };
}

export function website(lang) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': SITE_ID,
    name: 'Diwan',
    alternateName: 'ديوان',
    url: absUrl(localePath(lang, '/')),
    inLanguage: ['ar', 'en'],
    description: FACT[lang],
    publisher: { '@id': ORG_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${absUrl(localePath(lang, '/directory/'))}?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function faqPage(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({ '@type': 'Question', name: it.q, acceptedAnswer: { '@type': 'Answer', text: it.a } })),
  };
}

export function breadcrumbs(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absUrl(it.href) })),
  };
}

export function itemList(lang, name, entries) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: entries.length,
    itemListElement: entries.map((e, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: absUrl(localePath(lang, `/entry/${e.id}/`)),
      name: e.name,
    })),
  };
}

/** A browse page (door, industry, task, tool): CollectionPage with an ItemList inside. */
export function collectionPage(lang, path, name, description, entries, dateModified) {
  const url = absUrl(localePath(lang, path));
  const out = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#page`,
    url,
    name,
    description,
    inLanguage: lang,
    isPartOf: { '@id': SITE_ID },
    mainEntity: itemList(lang, name, entries),
  };
  if (dateModified) out.dateModified = dateModified;
  return out;
}

/** A hub page whose items are pages (industries, companies, tools), not entries: CollectionPage + ItemList of URLs. */
export function hubPage(lang, path, name, description, links, dateModified) {
  const url = absUrl(localePath(lang, path));
  const out = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#page`,
    url,
    name,
    description,
    inLanguage: lang,
    isPartOf: { '@id': SITE_ID },
    mainEntity: {
      '@type': 'ItemList',
      name,
      numberOfItems: links.length,
      itemListElement: links.map((l, i) => ({ '@type': 'ListItem', position: i + 1, url: absUrl(l.href), name: l.name })),
    },
  };
  if (dateModified) out.dateModified = dateModified;
  return out;
}

/** A company page: Organization with links to its own website, GitHub and Hugging Face. */
export function companyLd(c, lang, logo) {
  const url = absUrl(localePath(lang, `/company/${c.id}/`));
  const sameAs = [c.website, c.github, c.huggingface].filter(Boolean);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${url}#org`,
    name: c.name[lang],
    alternateName: c.name[lang === 'ar' ? 'en' : 'ar'] !== c.name[lang] ? c.name[lang === 'ar' ? 'en' : 'ar'] : undefined,
    url: c.website || url,
    mainEntityOfPage: url,
  };
  if (sameAs.length) ld.sameAs = sameAs;
  if (logo) ld.logo = absUrl(logo);
  if (c.country && /^[A-Z]{2}$/.test(c.country)) ld.address = { '@type': 'PostalAddress', addressCountry: c.country };
  if (!ld.alternateName) delete ld.alternateName;
  return ld;
}

// Which schema.org type fits each Diwan entry type.
function schemaType(e) {
  switch (e.type) {
    case 'dataset':
      return 'Dataset';
    case 'package':
    case 'skill':
    case 'plugin':
      return 'SoftwareSourceCode';
    case 'mcp-server':
    case 'api':
      return e.repo ? 'SoftwareSourceCode' : 'SoftwareApplication';
    case 'model':
      return 'SoftwareApplication';
    default:
      return 'CreativeWork'; // benchmark, guide, list
  }
}

/** Structured data for one entry page. */
export function entryLd(e, lang, company) {
  const type = schemaType(e);
  const url = absUrl(localePath(lang, `/entry/${e.id}/`));
  const ld = {
    '@context': 'https://schema.org',
    '@type': type,
    '@id': `${url}#item`,
    name: e.name,
    description: e.summary[lang],
    url: e.url,
    mainEntityOfPage: url,
    inLanguage: lang,
    keywords: [typeOne(e.type, 'en'), ...e.tags].join(', '),
    genre: typeLabel(e.type, lang),
    spatialCoverage: e.regions.map((r) => regionLabel(r, lang)),
    publisher: company
      ? { '@type': 'Organization', '@id': `${absUrl(localePath(lang, `/company/${company.id}/`))}#org`, name: company.name[lang], url: company.website || absUrl(localePath(lang, `/company/${company.id}/`)) }
      : { '@type': 'Organization', name: e.publisher },
    dateCreated: e.added,
    dateModified: e.last_checked,
    isPartOf: { '@id': SITE_ID },
  };
  if (e.license) ld.license = e.license;
  if (e.repo) {
    if (type === 'SoftwareSourceCode') ld.codeRepository = `https://github.com/${e.repo}`;
    else ld.sameAs = [`https://github.com/${e.repo}`];
  }
  if (type === 'SoftwareApplication') {
    ld.applicationCategory = e.type === 'model' ? 'AI model' : 'DeveloperApplication';
    ld.operatingSystem = 'Any';
  }
  if (type === 'Dataset') {
    ld.creator = { '@type': 'Organization', name: e.publisher };
    ld.isAccessibleForFree = true;
  }
  ld.additionalProperty = {
    '@type': 'PropertyValue',
    name: 'status',
    value: e.official ? t('en').official : t('en').community,
  };
  return ld;
}

/** Safe JSON for a <script type="application/ld+json"> tag. */
export function ldJson(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

// ---------- Updates section ----------

const ATTENDANCE = {
  online: 'https://schema.org/OnlineEventAttendanceMode',
  offline: 'https://schema.org/OfflineEventAttendanceMode',
  hybrid: 'https://schema.org/MixedEventAttendanceMode',
};

/** One event page: schema.org Event. */
export function eventLd(e, lang, { name, description, organizer }) {
  const url = absUrl(localePath(lang, `/events/${e.id}/`));
  const place = { '@type': 'Place', name: [e.city, regionLabel(e.country, 'en')].filter(Boolean).join(', '), address: { '@type': 'PostalAddress', addressCountry: e.country, ...(e.city ? { addressLocality: e.city } : {}) } };
  const virtual = { '@type': 'VirtualLocation', url: e.url };
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    '@id': `${url}#event`,
    name,
    description,
    startDate: e.starts,
    endDate: e.ends || e.starts,
    eventAttendanceMode: ATTENDANCE[e.attendance] || ATTENDANCE.offline,
    eventStatus: 'https://schema.org/EventScheduled',
    location: e.attendance === 'online' ? virtual : e.attendance === 'hybrid' ? [place, virtual] : place,
    organizer: organizer || { '@type': 'Organization', name: e.organizer },
    url: e.url,
    mainEntityOfPage: url,
    inLanguage: lang,
    isAccessibleForFree: undefined,
  };
  delete ld.isAccessibleForFree;
  return ld;
}

/** One news or release page: schema.org NewsArticle. */
export function newsLd(n, lang, { headline, description, about, image }) {
  const url = absUrl(localePath(lang, `/updates/${n.id}/`));
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    '@id': `${url}#article`,
    headline: headline.length > 110 ? `${headline.slice(0, 107)}…` : headline,
    description,
    datePublished: n.date,
    dateModified: n.checked || n.date,
    inLanguage: lang,
    url,
    mainEntityOfPage: url,
    image: absUrl(image || '/img/og-default.jpg'), // the item's own share image when we have one
    author: { '@id': ORG_ID },
    publisher: { '@id': ORG_ID },
    isBasedOn: n.url,
    ...(about.length ? { about } : {}),
    isPartOf: { '@id': SITE_ID },
  };
}

/** The communities page: CollectionPage with an ItemList of Organization. */
export function communitiesLd(lang, path, name, description, list, dateModified) {
  const url = absUrl(localePath(lang, path));
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#page`,
    url,
    name,
    description,
    inLanguage: lang,
    isPartOf: { '@id': SITE_ID },
    ...(dateModified ? { dateModified } : {}),
    mainEntity: {
      '@type': 'ItemList',
      name,
      numberOfItems: list.length,
      itemListElement: list.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Organization',
          name: c.name.en,
          ...(c.name.ar && c.name.ar !== c.name.en ? { alternateName: c.name.ar } : {}),
          url: c.url,
          description: c.summary[lang] || c.summary.en,
          ...(c.countries.length ? { areaServed: c.countries.map((x) => ({ '@type': 'Country', name: regionLabel(x, 'en') })) } : {}),
        },
      })),
    },
  };
}
