<div dir="rtl">

# موقع ديوان

[English](README.en.md)

هذا المستودع هو موقع ديوان على العنوان https://diwan-ai.github.io. الموقع ثابت (HTML فقط)، والعربية هي اللغة الأولى، والإنجليزية على `/en/`.

يقرأ الموقع بياناته وقت البناء من مستودعات ديوان:

- دليل ديوان: `index.json` من مستودع [diwan-ai/diwan](https://github.com/diwan-ai/diwan).
- مؤشر الجاهزية للوكلاء: من مستودع [diwan-ai/agent-ready-index](https://github.com/diwan-ai/agent-ready-index).
- البيان والحوكمة: من مستودع [diwan-ai/.github](https://github.com/diwan-ai/.github).

## التشغيل محليًا

تحتاج إلى Node.js 22.23.4 أو أحدث.

```sh
npm install
npm run dev        # خادم التطوير
npm run build      # بناء الموقع في مجلد dist
npm run preview    # معاينة نسخة البناء
```

إذا كانت مستودعات ديوان موجودة بجانب هذا المستودع (`../diwan` وغيره)، يقرأ البناء الملفات المحلية. وإلا يجلبها من GitHub.
لاستخدام مجلد آخر: اضبط `DIWAN_ROOT` على مسار المجلد الذي يحتوي على المستودعات، أو `DIWAN_DATA_DIR` على مسار مستودع ديوان نفسه (مثل شجرة عمل git منفصلة (worktree)).
لاستخدام GitHub دائمًا: `npm run build:remote`.

## للوكلاء

- `/llms.txt` و`/llms-full.txt`
- `/index.json` (نسخة من بيانات الدليل)
- نسخ Markdown من الصفحات الأساسية، مثل `/faq.md` و`/en/faq.md`

## النشر

يبني GitHub Actions الموقع وينشره على GitHub Pages عند كل دفع إلى `main`، ومرة كل يوم. راجع `.github/workflows/deploy.yml`.

## الترخيص

الشيفرة بترخيص MIT. الصور في `public/img/` مولّدة بالذكاء الاصطناعي.

</div>
