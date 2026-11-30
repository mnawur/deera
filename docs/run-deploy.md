# التشغيل والنشر — دِيرَة | DEERA

## المتطلبات
- Node.js 22 أو أحدث.
- لا يلزم أي مفتاح API ولا حساب في أي خدمة.

## التشغيل على جهازك
```bash
cd deera
npm install
npm run dev        # خادم تطوير على http://localhost:5173
```

## بناء النسخة المستقلة
```bash
npm run build      # الناتج في dist/
npm run preview    # معاينة الناتج على http://localhost:4173
```

`dist/` موقع ثابت كامل: صفحة واحدة، وملفات JS وCSS، والخطوط، ومجلد `media/` (١٩٦ ملفًا من الكتاب). يمكن رفعه كما هو إلى أي استضافة ثابتة مجانية، مثل GitHub Pages أو Netlify أو Cloudflare Pages، أو إلى خادم المدرسة.

- الروابط نسبية (`./`)، فيعمل الموقع من أي مسار فرعي.
- عند النشر على HTTPS يعمل عامل الخدمة، فتعمل الدروس التي فُتحت مرة دون اتصال.
- يمكن تثبيت المنصة على الآيباد أو الحاسوب كتطبيق (PWA) من قائمة المتصفح: «إضافة إلى الشاشة الرئيسية» أو «تثبيت».

### التشغيل من دون إنترنت ومن دون خادم
افتح `dist/` بأي خادم محلي بسيط، مثل `npx vite preview` أو `python3 -m http.server` داخل `dist/`. فتح `index.html` مباشرة بنقرتين لا يكفي، لأن المتصفحات تمنع تحميل الوحدات من `file://`.

## نسخة المعاينة على claude.ai
```bash
npx vite build --mode artifact && node tools/artifact.mjs
```
- يُنتج `dist-artifact/deera.html`، وهو صفحة واحدة مضمّنة، مع الخطوط وملفات `media/`.
- تُنشر عبر أداة Artifact على الرابط الخاص الحالي.
- داخل claude.ai تتوفر قدرتا الإملاء (للصوت) والغرفة (لهاتف المعلم).

## أدوات المحتوى والجودة
| الأمر | الغرض |
|---|---|
| `npx tsc --noEmit` | فحص الأنواع لكل ملفات المحتوى |
| `node --experimental-strip-types tools/registry.mjs` | يولّد `docs/compliance-log.csv` و`docs/media-registry.csv` و`docs/lesson-status.md` من ملفات المحتوى نفسها |
| `node tools/qa.cjs <ids> [viewport] [out.json]` | اختبار تراجعي على `localhost:4173`: أخطاء التشغيل، والطلبات الفاشلة، وتجاوز المحتوى حدود المسرح، والتمرير الأفقي |
| `node tools/shoot.cjs <id> <dir> [w] [h] [scenes]` | لقطات لكل مشاهد درس بعد كشف كل خطواته |
| `python3 tools/media.py` (دوال) | قص الصور من PDF الكتاب بدقة 200dpi |

## إضافة درس أو تعديله
1. المحتوى في `src/content/uN/<id>.ts`. كل مشهد كائن بيانات له `kind` وعنوان و`page` (الصفحة المطبوعة) و`covers` (عناصر الكتاب التي يغطيها).
2. أضف معرّف الدرس إلى `READY` في `src/content/curriculum.ts`.
3. شغّل `tsc` ثم البناء ثم `qa.cjs`، ثم أعد توليد السجلات بـ `registry.mjs`.

الصفحة الرقمية في PDF = الصفحة المطبوعة + ١.
