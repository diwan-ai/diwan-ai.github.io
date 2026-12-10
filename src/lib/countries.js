// Country AI profiles: the 22 Arab League countries (index.json `countries`).
// Facts only. No country score and no ranking: the pages show each company's own Agent-Ready score only.
// When index.json has no countries, every list here is empty and no country page, link or menu item is built.
import { getCountries } from './data.js';
import { getCatalog } from './catalog.js';
import { getFeed, isUpcoming } from './updates.js';

// Region groups, in page order. Countries inside a group are sorted by name in the page language.
export const COUNTRY_REGIONS = [
  { id: 'gcc', ar: 'دول مجلس التعاون الخليجي', en: 'Gulf (GCC)' },
  { id: 'levant', ar: 'بلاد الشام', en: 'Levant' },
  { id: 'nile', ar: 'وادي النيل', en: 'Nile Valley' },
  { id: 'maghreb', ar: 'المغرب العربي', en: 'Maghreb' },
  { id: 'horn', ar: 'القرن الأفريقي', en: 'Horn of Africa' },
  { id: 'other', ar: 'دول أخرى', en: 'Other countries' },
];
export const regionGroupLabel = (id, lang) => (COUNTRY_REGIONS.find((r) => r.id === id) || COUNTRY_REGIONS.at(-1))[lang];

// Words for the facts. Arabic is short Saudi MSA.
export const CW = {
  ar: {
    countries: 'الدول',
    country: 'الدولة',
    hubTitle: 'الذكاء الاصطناعي في الدول العربية: الاستراتيجيات والأنظمة',
    hubLead: 'لكل دولة من دول جامعة الدول العربية ملف بالحقائق المنشورة فقط: الاستراتيجية الوطنية، والجهات المسؤولة، والأنظمة، والنماذج الوطنية. ولكل حقيقة رابط إلى مصدر رسمي. لا نرتّب الدول ولا نمنحها درجات.',
    region: 'المنطقة',
    status: { published: 'استراتيجية وطنية منشورة', announced: 'استراتيجية معلنة دون نص كامل منشور', none: 'لا توجد استراتيجية وطنية منشورة' },
    strategy: 'الاستراتيجية الوطنية للذكاء الاصطناعي',
    authorities: 'الجهات المسؤولة',
    laws: 'الأنظمة والأدلة الإرشادية',
    models: 'النماذج الوطنية',
    openData: 'البيانات المفتوحة',
    initiatives: 'مبادرات ووثائق أخرى',
    companies: 'الشركات في ديوان',
    entries: 'موارد هذه الدولة في الدليل',
    events: 'الفعاليات القادمة',
    communities: 'المجتمعات',
    role: { ai: 'تقود سياسات الذكاء الاصطناعي', data: 'حماية البيانات', digital: 'الحكومة الرقمية والاتصالات', cyber: 'الأمن السيبراني', other: 'جهة أخرى' },
    kind: { 'data-protection': 'حماية البيانات الشخصية', 'ai-law': 'نظام للذكاء الاصطناعي', 'ai-guideline': 'مبادئ وأدلة للذكاء الاصطناعي', other: 'وثيقة تنظيمية' },
    noStrategy: (d) => `لم نجد استراتيجية وطنية منشورة للذكاء الاصطناعي حتى ${d}.`,
    noStrategyText: (d) => `لم نجد نصًّا رسميًّا كاملًا للاستراتيجية حتى ${d}. الروابط أدناه هي ما نُشر عنها.`,
    thin: (d) => `هذا ملف قصير لأننا لم نجد مصادر رسمية أكثر حتى ${d}. إن كنت تعرف مصدرًا رسميًّا، فاقترح تصحيحًا.`,
    lastChecked: 'آخر تحقق من المصادر',
    suggestFix: 'اقترح تصحيحًا',
    inDiwan: 'في ديوان',
    langs: 'اللغات',
    publisher: 'الناشر',
    authCount: (n) => (n === 0 ? 'لا توجد جهات مدرجة' : n === 1 ? 'جهة واحدة' : n === 2 ? 'جهتان' : n <= 10 ? `${n} جهات` : `${n} جهة`),
    coCount: (n) => (n === 0 ? 'لا شركات في ديوان بعد' : n === 1 ? 'شركة واحدة في ديوان' : n === 2 ? 'شركتان في ديوان' : n <= 10 ? `${n} شركات في ديوان` : `${n} شركة في ديوان`),
    docs: 'الوثائق',
    allCountries: 'كل الدول',
    noRanking: 'الترتيب أبجدي داخل كل منطقة.',
    companyCountry: 'ملف الدولة',
    seeCommunities: 'كل المجتمعات',
    yearUnknown: 'دون سنة واضحة',
  },
  en: {
    countries: 'Countries',
    country: 'Country',
    hubTitle: 'AI in the Arab countries: strategies and laws',
    hubLead: 'One profile for each Arab League country, with published facts only: the national strategy, the authorities, the laws and the national models. Every fact links to an official source. We do not rank or score countries.',
    region: 'Region',
    status: { published: 'National AI strategy published', announced: 'Strategy announced, no full text online', none: 'No published national AI strategy' },
    strategy: 'National AI strategy',
    authorities: 'Authorities',
    laws: 'Laws and guidelines',
    models: 'National models',
    openData: 'Open data',
    initiatives: 'Other initiatives and documents',
    companies: 'Companies in Diwan',
    entries: 'Directory entries for this country',
    events: 'Upcoming events',
    communities: 'Communities',
    role: { ai: 'Leads AI policy', data: 'Data protection', digital: 'Digital government and ICT', cyber: 'Cyber security', other: 'Other' },
    kind: { 'data-protection': 'Personal data protection', 'ai-law': 'AI law', 'ai-guideline': 'AI principles and guidelines', other: 'Regulation' },
    noStrategy: (d) => `No published national AI strategy found as of ${d}.`,
    noStrategyText: (d) => `No full official strategy text found as of ${d}. The links below are what was published about it.`,
    thin: (d) => `This is a short profile because we found no more official sources as of ${d}. If you know an official source, suggest a fix.`,
    lastChecked: 'Sources last checked',
    suggestFix: 'Suggest a fix',
    inDiwan: 'In Diwan',
    langs: 'Languages',
    publisher: 'Publisher',
    authCount: (n) => (n === 0 ? 'No authorities listed' : `${n} ${n === 1 ? 'authority' : 'authorities'}`),
    coCount: (n) => (n === 0 ? 'No companies in Diwan yet' : `${n} ${n === 1 ? 'company' : 'companies'} in Diwan`),
    docs: 'Documents',
    allCountries: 'All countries',
    noRanking: 'Alphabetical order inside each region.',
    companyCountry: 'Country profile',
    seeCommunities: 'All communities',
    yearUnknown: 'no clear year',
  },
};

/** Sort countries by name in the page language (Arabic order on Arabic pages). */
export const byName = (lang) => (a, b) => a.name[lang].localeCompare(b.name[lang], lang);

let promise;
/**
 * Every profile joined with the Diwan data:
 * { list, byId, byCode, groups: [{ id, list }], hrefOf(code) }.
 * Each profile gets: companies (country === code), entries (regions has code), events (upcoming, in the country),
 * communities (countries has code), docs (strategy + laws), thin (true when there is almost nothing to show).
 */
export function getCountryData() {
  promise ??= (async () => {
    const [raw, cat, feed] = await Promise.all([getCountries(), getCatalog(), getFeed()]);
    const list = raw.map((c) => {
      const companies = cat.companies.filter((x) => x.country === c.code);
      const entries = cat.entries.filter((e) => e.regions.includes(c.code));
      const events = feed.events.filter((e) => e.country === c.code && isUpcoming(e) && e.attendance !== 'online');
      const communities = feed.communities.filter((x) => x.countries.includes(c.code));
      const facts = c.strategy.length + c.authorities.length + c.laws.length + c.national_models.length + c.initiatives.length + (c.open_data ? 1 : 0);
      return { ...c, companies, entries, events, communities, facts, thin: facts <= 2 };
    });
    const byId = new Map(list.map((c) => [c.id, c]));
    const byCode = new Map(list.map((c) => [c.code, c]));
    const groups = COUNTRY_REGIONS.map((r) => ({ id: r.id, list: list.filter((c) => (COUNTRY_REGIONS.some((x) => x.id === c.region) ? c.region : 'other') === r.id) })).filter((g) => g.list.length);
    return {
      list,
      byId,
      byCode,
      groups,
      /** Arabic-form path of a country page, or '' when there is no profile for this code. */
      hrefOf: (code) => (code && byCode.has(String(code).toUpperCase()) ? `/country/${String(code).toLowerCase()}/` : ''),
    };
  })();
  return promise;
}

/** The newest sources_checked date of all profiles. */
export const newestChecked = (list) => list.map((c) => c.sources_checked).filter(Boolean).sort().at(-1) || '';
