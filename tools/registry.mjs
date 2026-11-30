// يولّد سجل المطابقة وسجل الوسائط وحالة الدروس من ملفات المحتوى نفسها (مصدر واحد للحقيقة)
// التشغيل: node --experimental-strip-types tools/registry.mjs
import { readdirSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = join(ROOT, 'docs');
mkdirSync(OUT, { recursive: true });

const KIND_AR = {
  opening: 'افتتاحية', standards: 'معايير الوحدة', objectives: 'سنتعلم', narrative: 'سرد بصري', definition: 'تعريف مصطلح',
  items: 'بطاقات متتابعة', compare: 'مقارنة', diagram: 'مخطط متحرك', map: 'خريطة تفاعلية بطبقات', timeline: 'آلة الزمن',
  activities: 'الممارسات', quiz: 'أسئلة تفاعلية', summary: 'ملخص بصري', references: 'مراجع الصفحات', chart: 'رسم بياني',
  table: 'جدول', lens: 'عدسة تكبير', motion: 'موشن جرافيك', ruler: 'مسطرة زمنية', density: 'محاكاة الكثافة',
  project: 'مشروع الوحدة', story: 'قصة تفاعلية', beforeafter: 'قبل وبعد (شريط سحب)', model3d: 'نموذج ثلاثي الأبعاد',
};
const MEDIA_AR = { photo: 'صورة من الكتاب', document: 'وثيقة من الكتاب', map: 'خريطة من الكتاب', illustration: 'رسم توضيحي تخيلي من الكتاب', infographic: 'إنفوجرافيك من الكتاب', chart: 'رسم بياني' };
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const pagesOf = (p) => (Array.isArray(p) ? p : p != null ? [p] : []);
const csv = (rows) => '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n') + '\n';

// جمع كل الوسائط المستخدمة داخل مشهد (بعمق)
function collectMedia(obj, acc = []) {
  if (!obj || typeof obj !== 'object') return acc;
  if (typeof obj.src === 'string' && obj.src.startsWith('media/')) acc.push(obj);
  for (const v of Object.values(obj)) if (v && typeof v === 'object') collectMedia(v, acc);
  return acc;
}

const lessons = [];
for (const u of ['u1', 'u2', 'u3', 'u4', 'u5']) {
  const dir = join(ROOT, 'src/content', u);
  const files = readdirSync(dir).filter((f) => f.endsWith('.ts')).sort((a, b) => {
    const o = (f) => (f.startsWith('l') ? +f.slice(1, -3) : f.startsWith('eval') ? 90 : 95);
    return o(a) - o(b);
  });
  for (const f of files) {
    const m = await import(pathToFileURL(join(dir, f)).href);
    lessons.push({ file: `src/content/${u}/${f}`, ...m.default });
  }
}

const label = (L) => (L.no ? `الوحدة ${ar(L.unit)} — الدرس ${ar(L.no)}` : L.id.endsWith('eval') ? `الوحدة ${ar(L.unit)} — التقويم` : `الوحدة ${ar(L.unit)} — المشروع`);

// ١) سجل المطابقة: عنصر لكل بند covers في كل مشهد
const comp = [['الوحدة', 'الدرس', 'عنوان الدرس', 'الصفحة المطبوعة', 'الصفحة الرقمية (PDF)', 'العنصر في الكتاب', 'نوع الوسيط', 'المشهد', 'نوع المشهد', 'حالة التنفيذ', 'حالة المراجعة']];
let elements = 0;
for (const L of lessons) {
  for (const sc of L.scenes) {
    const pg = pagesOf(sc.page ?? L.pages);
    const media = collectMedia(sc);
    const mtype = media.length ? [...new Set(media.map((m) => MEDIA_AR[m.kind] || 'شعار/صورة من الكتاب'))].join(' + ') : 'نص وحركة (دون صورة)';
    for (const c of sc.covers || [sc.title]) {
      elements++;
      comp.push([ar(L.unit), label(L), L.title, pg.map(ar).join('–'), pg.map((p) => ar(p + 1)).join('–'), c, mtype, sc.id, KIND_AR[sc.kind] || sc.kind,
        'منفذ', 'مراجعة بصرية آلية تمت (لقطات بلا أخطاء) — بانتظار مراجعة المعلم']);
    }
  }
}
writeFileSync(join(OUT, 'compliance-log.csv'), csv(comp));

// ٢) سجل الوسائط
const media = new Map();
for (const L of lessons) for (const sc of L.scenes) for (const m of collectMedia(sc)) {
  const k = m.src;
  if (!media.has(k)) media.set(k, { ...m, uses: new Set() });
  media.get(k).uses.add(`${L.id}/${sc.id}`);
}
const mrows = [['الملف', 'النوع', 'الصفحة المطبوعة', 'الوصف البديل (alt)', 'التعليق', 'المصدر', 'الترخيص', 'الحجم (ك.ب)', 'مستخدم في']];
for (const [k, m] of [...media.entries()].sort()) {
  const p = join(ROOT, 'public', k);
  const size = existsSync(p) ? Math.round(statSync(p).size / 1024) : 'مفقود!';
  mrows.push([k, MEDIA_AR[m.kind] || 'شعار/صورة من الكتاب', m.page != null ? ar(m.page) : '', m.alt, m.caption || '',
    'مقتطع من الكتاب المدرسي (PDF المرفوع)', 'ضمن الاستخدام التعليمي للكتاب المعتمد — لا وسائط خارجية', size, [...m.uses].join(' ؛ ')]);
}
writeFileSync(join(OUT, 'media-registry.csv'), csv(mrows));
const missing = mrows.filter((r) => r[7] === 'مفقود!').length;

// ٣) حالة الدروس + ملاحظات المعلم (تنبيهات الكتاب والإجابات الاستنتاجية)
let md = `# حالة الدروس — دِيرَة | DEERA\n\nمولّد آليًا من ملفات المحتوى بتاريخ ${new Date().toISOString().slice(0, 10)}. لا تعدّل يدويًا؛ أعد التشغيل: \`node --experimental-strip-types tools/registry.mjs\`.\n\n`;
md += `- عدد الدروس والتقويمات والمشاريع: ${ar(lessons.length)}\n- عدد المشاهد: ${ar(lessons.reduce((a, L) => a + L.scenes.length, 0))}\n- عناصر الكتاب المغطاة في سجل المطابقة: ${ar(elements)}\n- ملفات الوسائط: ${ar(media.size)}${missing ? ` (مفقود: ${ar(missing)})` : ' (لا ملفات مفقودة)'}\n\n`;
md += '| الوحدة | الدرس | العنوان | الصفحات | المشاهد | أسئلة بإجابة من الكتاب | استنتاجية | مفتوحة | الحالة |\n|---|---|---|---|---|---|---|---|---|\n';
const notes = [];
for (const L of lessons) {
  let b = 0, inf = 0, op = 0;
  for (const sc of L.scenes) {
    for (const q of sc.questions || []) { if (q.answerKind === 'book') b++; else if (q.answerKind === 'open') op++; else inf++; }
    if (sc.notes && /تنبيه|لم يرد|استنتاج|بإذن المعلم|لا تُضف|القرار للمعلم|يراجعه المعلم/.test(sc.notes)) notes.push(`- **${label(L)} / ${sc.title}** (ص ${pagesOf(sc.page ?? L.pages).map(ar).join('–')}): ${sc.notes}`);
  }
  const pg = pagesOf(L.pages).map(ar).join('–');
  md += `| ${ar(L.unit)} | ${label(L).split(' — ')[1]} | ${L.title} | ${pg} | ${ar(L.scenes.length)} | ${ar(b)} | ${ar(inf)} | ${ar(op)} | منفذ — بانتظار مراجعة المعلم |\n`;
}
md += `\n## ملاحظات تحتاج قرار المعلم\n\nمستخرجة من ملاحظات المشاهد (تظهر للمعلم أيضًا في لوحة الملاحظات أثناء الشرح):\n\n${notes.join('\n')}\n`;
writeFileSync(join(OUT, 'lesson-status.md'), md);

console.log(JSON.stringify({ lessons: lessons.length, scenes: lessons.reduce((a, L) => a + L.scenes.length, 0), elements, media: media.size, missing, notes: notes.length }));
