// Short fixed texts that must read the same everywhere (so AI tools quote one definition).
// The wording comes from the Diwan repos: MANIFESTO, README, GOVERNANCE, CONTRIBUTING, METHOD, mcp/README.
import { REPO, typeOne } from './i18n.js';

/** "About Diwan in one paragraph". Same facts in both languages. */
export const FACT = {
  en: 'Diwan (ديوان) is an open-source community project: the open record of Arabic and MENA AI (models, datasets, benchmarks, packages, agent skills, plugins and MCP servers), plus the Agent-Ready Index, a public, monthly score of how ready MENA companies and government platforms are for AI agents. Data is CC0 and code is MIT.',
  ar: 'ديوان (Diwan) مشروع مجتمعي مفتوح المصدر: السجلّ المفتوح للذكاء الاصطناعي بالعربية وفي منطقة الشرق الأوسط وشمال أفريقيا (نماذج، ومجموعات بيانات، ومعايير تقييم، وحزم، ومهارات وكلاء، وإضافات، وخوادم MCP)، ومعه مؤشر الجاهزية للوكلاء: تقييم شهري متاح للجميع يقيس مدى جاهزية الشركات والمنصات الحكومية في المنطقة لوكلاء الذكاء الاصطناعي. البيانات متاحة بترخيص CC0، والشيفرة بترخيص MIT.',
};

export const FACT_TITLE = { en: 'About Diwan in one paragraph', ar: 'ديوان في فقرة واحدة' };

/** The first sentence of an entry page: a full fact that stands alone. */
export function entryLead(e, lang) {
  if (lang === 'ar') {
    return `«${e.name}» ${typeOne(e.type, 'ar')} من نشر ${e.publisher}، ضمن دليل ديوان للذكاء الاصطناعي بالعربية وفي منطقة الشرق الأوسط وشمال أفريقيا.`;
  }
  const one = typeOne(e.type, 'en').toLowerCase().replace('mcp', 'MCP').replace('api', 'API');
  const article = /^[aeiou]/i.test(one) ? 'an' : 'a';
  return `${e.name} is ${article} ${one} by ${e.publisher}, listed in Diwan, the open record of Arabic and MENA AI.`;
}

const MCP_URL = `${REPO}/tree/main/mcp`;

/** FAQ: answer first, short, facts only. Each answer is plain text (links added as `links`). */
export const FAQ = {
  en: [
    { q: 'What is Diwan?', a: FACT.en },
    {
      q: 'Who runs Diwan?',
      a: 'Diwan belongs to its community, not to one person or one company. Reviewers approve pull requests and maintainers merge them and decide on the roadmap. Until there are 3 maintainers, the founder leads; after that, the founder has one vote like everyone else.',
      link: '/governance/',
    },
    {
      q: 'Is Diwan an official or government project?',
      a: 'No. Diwan is an open community project. Maintainers come from many countries and companies, so no single person or company controls Diwan.',
      link: '/governance/',
    },
    {
      q: 'How does Diwan decide that an entry is "official"?',
      a: 'An entry is marked official only when its owner published the resource on its own domain or in its own GitHub or Hugging Face organisation, with a link that proves it. No vote can change this rule. Everything else is a community entry, and community entries are welcome.',
    },
    {
      q: 'What is the Agent-Ready Index?',
      a: 'The Agent-Ready Index is a public, monthly score of how ready the MENA region\'s companies and government platforms are for AI agents. Each organisation gets a score from 0 to 100, based only on public facts that anyone can check.',
      link: '/agent-ready-index/',
    },
    {
      q: 'How is the Agent-Ready Index scored?',
      a: 'Points come from public evidence: an official MCP server (30), public API documentation (15), an OpenAPI description (15), llms.txt (10), agent-readable documentation (10), safe agent sign-in (10) and Arabic (10). Grades: 80 to 100 Agent-ready, 50 to 79 On the way, 20 to 49 Early, 0 to 19 Not yet.',
      link: '/agent-ready-index/',
    },
    {
      q: 'How do I add a resource to Diwan?',
      a: 'Copy any file in entries/<type>/ of the diwan repo and fill it in; the file name must match the id. Write the summary in both English and Arabic. Run npm install and npm run build, then open one pull request per entry.',
      link: '/about/',
    },
    {
      q: 'What licences does Diwan use?',
      a: 'The data in entries/ is CC0 (public domain). The code is MIT.',
    },
    {
      q: 'Is there an MCP server for Diwan?',
      a: 'Yes. A small, read-only MCP server lets an AI agent search the Diwan directory with two tools: search_resources and get_resource. It lives in the mcp folder of the diwan repo.',
      href: MCP_URL,
    },
    {
      q: 'Can AI agents read Diwan?',
      a: 'Yes. Every entry is a YAML file, and the build makes index.json and llms.txt so AI agents can read the whole record. This site also serves /index.json, /llms.txt and /llms-full.txt.',
    },
  ],
  ar: [
    { q: 'ما هو ديوان؟', a: FACT.ar },
    {
      q: 'من يدير ديوان؟',
      a: 'ديوان ملك لمجتمعه، لا لفرد أو شركة. يوافق المراجعون على طلبات الدمج، ويدمجها المشرفون ويحددون خطة التطوير. ويتولى المؤسس القيادة حتى يصل عدد المشرفين إلى 3، وبعدها يكون له صوت واحد مثل الجميع.',
      link: '/governance/',
    },
    {
      q: 'هل ديوان مشروع رسمي أو حكومي؟',
      a: 'لا. ديوان مشروع مجتمعي مفتوح. مشرفوه من بلدان وشركات متعددة، فلا ينفرد شخص أو شركة بالتحكّم فيه.',
      link: '/governance/',
    },
    {
      q: 'كيف يقرر ديوان أن المُدخَل «رسمي»؟',
      a: 'لا يُصنَّف المُدخَل رسميًا إلا إذا نشرت الجهة المالكة المورد على نطاقها الخاص أو ضمن حساب مؤسستها على GitHub أو Hugging Face، مع رابط يثبت ذلك. ولا يمكن لأي تصويت تجاوز هذه القاعدة. وما عدا ذلك يُصنَّف مجتمعيًا، ونرحّب بالمُدخَلات المجتمعية.',
    },
    {
      q: 'ما هو مؤشر الجاهزية للوكلاء؟',
      a: 'تقييم شهري متاح للجميع يقيس مدى جاهزية الشركات والمنصات الحكومية في منطقة الشرق الأوسط وشمال أفريقيا لوكلاء الذكاء الاصطناعي. تحصل كل جهة على درجة من 0 إلى 100، تستند فقط إلى معلومات متاحة للجميع ويمكن لأي شخص التحقق منها.',
      link: '/agent-ready-index/',
    },
    {
      q: 'كيف تُحتسب نقاط مؤشر الجاهزية للوكلاء؟',
      a: 'نحتسب كل نقطة بناءً على دليل متاح للجميع: خادم MCP رسمي (30)، وتوثيق متاح للجميع لواجهة برمجة التطبيقات (15)، ووصف OpenAPI (15)، وملف llms.txt (10)، وتوثيق يمكن للوكلاء قراءته (10)، وتسجيل دخول آمن للوكلاء (10)، والعربية (10). المستويات: من 80 إلى 100 جاهز للوكلاء، ومن 50 إلى 79 في طريقه للجاهزية، ومن 20 إلى 49 في مرحلة مبكرة، ومن 0 إلى 19 غير جاهز بعد.',
      link: '/agent-ready-index/',
    },
    {
      q: 'كيف أضيف موردًا إلى ديوان؟',
      a: 'انسخ أي ملف من entries/<type>/ في مستودع diwan واملأ بياناته، ويجب أن يطابق اسم الملف قيمة id. اكتب الملخّص بالعربية والإنجليزية. شغّل npm install ثم npm run build، ثم افتح طلب دمج مستقلًا لكل مُدخَل.',
      link: '/about/',
    },
    {
      q: 'ما التراخيص التي يستخدمها ديوان؟',
      a: 'البيانات في entries/ متاحة بموجب CC0 (ضمن الملك العام)، والشيفرة البرمجية مرخّصة بموجب MIT.',
    },
    {
      q: 'هل يوجد خادم MCP لديوان؟',
      a: 'نعم. خادم MCP صغير للقراءة فقط يتيح لوكيل الذكاء الاصطناعي البحث في دليل ديوان بأداتين: search_resources وget_resource. وهو موجود في مجلد mcp داخل مستودع diwan.',
      href: MCP_URL,
    },
    {
      q: 'هل يستطيع وكلاء الذكاء الاصطناعي قراءة ديوان؟',
      a: 'نعم. كل مُدخَل عبارة عن ملف YAML، وتُنتج عملية البناء ملفَي index.json وllms.txt ليتمكّن وكلاء الذكاء الاصطناعي من قراءة السجلّ كاملًا. ويوفّر هذا الموقع أيضًا /index.json و/llms.txt و/llms-full.txt.',
    },
  ],
};
