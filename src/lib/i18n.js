// Labels, paths and small text helpers for the two languages.
// Long texts are NOT here: they come from the Diwan repos (see data.js).

export const SITE = 'https://diwan-ai.github.io';
export const GITHUB = 'https://github.com/diwan-ai';
export const REPO = 'https://github.com/diwan-ai/diwan';
export const LANGS = ['ar', 'en'];

/** Path in a language. path is the Arabic (root) form, e.g. "/directory/". */
export function localePath(lang, path = '/') {
  return lang === 'en' ? `/en${path}` : path;
}

/** Full URL of a page. */
export function absUrl(path) {
  return new URL(path, SITE).href;
}

// Type labels reuse the titles from diwan/scripts/build.mjs.
export const TYPES = [
  { id: 'model', en: 'Models', ar: 'النماذج', one_en: 'Model', one_ar: 'نموذج' },
  { id: 'dataset', en: 'Datasets', ar: 'مجموعات البيانات', one_en: 'Dataset', one_ar: 'مجموعة بيانات' },
  { id: 'benchmark', en: 'Benchmarks and leaderboards', ar: 'معايير التقييم ولوحات الصدارة', one_en: 'Benchmark', one_ar: 'معيار تقييم' },
  { id: 'package', en: 'Packages and libraries', ar: 'الحزم والمكتبات', one_en: 'Package', one_ar: 'حزمة' },
  { id: 'skill', en: 'Agent skills', ar: 'مهارات الوكلاء', one_en: 'Agent skill', one_ar: 'مهارة وكيل' },
  { id: 'plugin', en: 'Plugins', ar: 'الإضافات', one_en: 'Plugin', one_ar: 'إضافة' },
  { id: 'mcp-server', en: 'MCP servers', ar: 'خوادم MCP', one_en: 'MCP server', one_ar: 'خادم MCP' },
  { id: 'api', en: 'Agent-ready APIs', ar: 'واجهات برمجة التطبيقات الجاهزة للوكلاء', one_en: 'API', one_ar: 'واجهة برمجة تطبيقات' },
  { id: 'list', en: 'Other lists', ar: 'قوائم أخرى', one_en: 'List', one_ar: 'قائمة' },
];
export const typeInfo = (id) => TYPES.find((t) => t.id === id) || { id, en: id, ar: id, one_en: id, one_ar: id };
export const typeLabel = (id, lang) => typeInfo(id)[lang];
export const typeOne = (id, lang) => typeInfo(id)[`one_${lang}`];

export const REGIONS = {
  MENA: { en: 'MENA', ar: 'الشرق الأوسط وشمال أفريقيا' },
  GLOBAL: { en: 'Global', ar: 'عالمي' },
  SA: { en: 'Saudi Arabia', ar: 'السعودية' },
  AE: { en: 'UAE', ar: 'الإمارات' },
  QA: { en: 'Qatar', ar: 'قطر' },
  KW: { en: 'Kuwait', ar: 'الكويت' },
  BH: { en: 'Bahrain', ar: 'البحرين' },
  OM: { en: 'Oman', ar: 'عُمان' },
  EG: { en: 'Egypt', ar: 'مصر' },
  JO: { en: 'Jordan', ar: 'الأردن' },
  LB: { en: 'Lebanon', ar: 'لبنان' },
  IQ: { en: 'Iraq', ar: 'العراق' },
  SY: { en: 'Syria', ar: 'سوريا' },
  PS: { en: 'Palestine', ar: 'فلسطين' },
  YE: { en: 'Yemen', ar: 'اليمن' },
  MA: { en: 'Morocco', ar: 'المغرب' },
  DZ: { en: 'Algeria', ar: 'الجزائر' },
  TN: { en: 'Tunisia', ar: 'تونس' },
  LY: { en: 'Libya', ar: 'ليبيا' },
  SD: { en: 'Sudan', ar: 'السودان' },
};
export const regionLabel = (code, lang) => REGIONS[code]?.[lang] || code;

// Short UI labels. Arabic is short Saudi MSA.
export const UI = {
  ar: {
    siteName: 'ديوان',
    tagline: 'السجلّ المفتوح للذكاء الاصطناعي العربي',
    skip: 'تخطَّ إلى المحتوى',
    menu: 'القائمة',
    home: 'الرئيسية',
    directory: 'الدليل',
    index: 'مؤشر الجاهزية للوكلاء',
    manifesto: 'البيان',
    governance: 'الحوكمة',
    contribute: 'ساهم',
    about: 'عن ديوان',
    faq: 'الأسئلة الشائعة',
    switchLang: 'English',
    switchLangName: 'English',
    official: 'رسمي',
    community: 'مجتمعي',
    type: 'النوع',
    region: 'المنطقة',
    status: 'الحالة',
    all: 'الكل',
    search: 'ابحث في الدليل',
    searchPh: 'اسم، ناشر، وسم…',
    publisher: 'الناشر',
    regions: 'المناطق',
    tags: 'الوسوم',
    license: 'الترخيص',
    links: 'الروابط',
    website: 'الموقع',
    repo: 'المستودع',
    evidence: 'إثبات الصفة الرسمية',
    added: 'تاريخ الإضافة',
    lastChecked: 'آخر تحقق',
    source: 'المصدر',
    cite: 'للاستشهاد',
    editOnGithub: 'عدّل على GitHub',
    entries: 'المُدخَلات',
    entriesCount: 'عدد المُدخَلات',
    officialCount: 'المُدخَلات الرسمية',
    typesCount: 'الأنواع',
    browseAll: 'تصفّح الدليل كاملًا',
    byType: 'حسب النوع',
    viewEntry: 'عرض التفاصيل',
    share: 'شارك',
    copyLink: 'انسخ الرابط',
    copied: 'تم النسخ',
    breadcrumbs: 'مسار التنقل',
    showing: 'المعروض',
    noResults: 'لا توجد نتائج مطابقة.',
    reset: 'إعادة الضبط',
    scores: 'النتائج',
    method: 'طريقة احتساب النقاط',
    scanComing: 'الفحص الأول قادم قريبًا. لن نعرض أي درجة قبل نشر نتائج حقيقية بأدلتها.',
    targets: 'الجهات في قائمة الفحص الأول',
    org: 'الجهة',
    sector: 'القطاع',
    country: 'الدولة',
    score: 'الدرجة',
    grade: 'المستوى',
    grades: { ready: 'جاهز للوكلاء', way: 'في طريقه للجاهزية', early: 'في مرحلة مبكرة', notyet: 'غير جاهز بعد' },
    scanOf: 'فحص',
    readOnGithub: 'اقرأ على GitHub',
    whatWeBuild: 'ما نبنيه',
    whatIs: 'ما هو ديوان؟',
    startContributing: 'ابدأ المساهمة',
    contributeGuide: 'إرشادات المساهمة',
    forAgents: 'للوكلاء والأدوات',
    footerData: 'البيانات بترخيص CC0، والشيفرة بترخيص MIT.',
    footerImages: 'الصور مولّدة بالذكاء الاصطناعي.',
    footerLogos: 'الشعارات ملك لأصحابها، وتُعرض فقط للتعريف بكل مورد. لطلب إزالة شعار، افتح بلاغًا (Issue).',
    notFound: 'الصفحة غير موجودة',
    backHome: 'العودة إلى الرئيسية',
    entryWord: 'مُدخَل',
    imageAlt: 'نمط هندسي إسلامي يتحوّل إلى خطوط دوائر إلكترونية (صورة مولّدة بالذكاء الاصطناعي)',
    majlisAlt: 'مجلس عند الغروب وكتاب مفتوح يتحوّل إلى شبكة من الضوء (صورة مولّدة بالذكاء الاصطناعي)',
  },
  en: {
    siteName: 'Diwan',
    tagline: 'The open record of Arabic and MENA AI',
    skip: 'Skip to content',
    menu: 'Menu',
    home: 'Home',
    directory: 'Directory',
    index: 'Agent-Ready Index',
    manifesto: 'Manifesto',
    governance: 'Governance',
    contribute: 'Contribute',
    about: 'About',
    faq: 'FAQ',
    switchLang: 'العربية',
    switchLangName: 'العربية',
    official: 'Official',
    community: 'Community',
    type: 'Type',
    region: 'Region',
    status: 'Status',
    all: 'All',
    search: 'Search the directory',
    searchPh: 'Name, publisher, tag…',
    publisher: 'Publisher',
    regions: 'Regions',
    tags: 'Tags',
    license: 'License',
    links: 'Links',
    website: 'Website',
    repo: 'Repository',
    evidence: 'Proof it is official',
    added: 'Added',
    lastChecked: 'Last checked',
    source: 'Source',
    cite: 'Cite this',
    editOnGithub: 'Edit on GitHub',
    entries: 'Entries',
    entriesCount: 'Entries',
    officialCount: 'Official entries',
    typesCount: 'Types',
    browseAll: 'Browse the full directory',
    byType: 'By type',
    viewEntry: 'View details',
    share: 'Share',
    copyLink: 'Copy link',
    copied: 'Copied',
    breadcrumbs: 'Breadcrumbs',
    showing: 'Showing',
    noResults: 'No matching entries.',
    reset: 'Reset',
    scores: 'Scores',
    method: 'Scoring method',
    scanComing: 'The first scan is coming soon. We will not show any score before real results with evidence are published.',
    targets: 'Organisations in the first scan list',
    org: 'Organisation',
    sector: 'Sector',
    country: 'Country',
    score: 'Score',
    grade: 'Grade',
    grades: { ready: 'Agent-ready', way: 'On the way', early: 'Early', notyet: 'Not yet' },
    scanOf: 'Scan',
    readOnGithub: 'Read on GitHub',
    whatWeBuild: 'What we are building',
    whatIs: 'What is Diwan?',
    startContributing: 'Start contributing',
    contributeGuide: 'Contributing guide',
    forAgents: 'For agents and tools',
    footerData: 'Data is CC0. Code is MIT.',
    footerImages: 'Images are AI-generated.',
    footerLogos: 'Logos belong to their owners and are shown only to identify each resource. To remove one, open an issue.',
    notFound: 'Page not found',
    backHome: 'Back to home',
    entryWord: 'entry',
    imageAlt: 'An Islamic star pattern turning into circuit lines (AI-generated image)',
    majlisAlt: 'A majlis at dusk with an open book turning into a network of light (AI-generated image)',
  },
};

export const t = (lang) => UI[lang];
export const other = (lang) => (lang === 'ar' ? 'en' : 'ar');
export const dir = (lang) => (lang === 'ar' ? 'rtl' : 'ltr');
export const ogLocale = (lang) => (lang === 'ar' ? 'ar_SA' : 'en_US');

/** Date as YYYY-MM-DD with 0-9 digits, same in both languages. */
export const fmtDate = (d) => String(d).slice(0, 10);

/** Count entries per type, only types that have entries, in the TYPES order. */
export function countByType(entries) {
  return TYPES.map((t) => ({ ...t, count: entries.filter((e) => e.type === t.id).length })).filter((t) => t.count > 0);
}

/** GitHub link to the YAML file of an entry. */
export const editUrl = (e) => `${REPO}/blob/main/entries/${e.type}/${e.id}.yaml`;
