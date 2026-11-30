// يولّد مشهد موشن جرافيك لكل درس من نصوص مشاهده وصوره نفسها (نص الكتاب حرفيًا) — لا إضافة معلومات
// التشغيل: node --experimental-strip-types tools/gen-motion.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const ROOT = new URL('..', import.meta.url).pathname;
const PLANS = {
  u1l2: ['رحلة المصادر: من الأثر إلى الحقيقة', ['def', 'forms', 'primsec', 'steps']],
  u1l3: ['كيف يعمل الباحث التاريخي؟', ['def1', 'values', 'def2', 'imp']],
  u1l5: ['الحقيقة التاريخية في مواجهة التزييف', ['def2', 'types', 'effects', 'keep']],
  u2l1: ['آلة الزمن: الجذور الحضارية لأرض الكويت', ['time', 'close']],
  u2l3: ['مسيرة التحديات وصنع الإنجازات', ['time']],
  u2l4: ['من الإمارة إلى الدولة الحديثة', ['time']],
  u2l5: ['دولة الكويت المعاصرة', ['time', 'unity']],
  u3l3: ['الإنسان بين مظاهر السطح والمناخ', ['def-surface', 'define-forms', 'def-climate', 'elements', 'joint']],
  u3l4: ['كيف تنشأ الحدود السياسية؟', ['def', 'origin', 'draw', 'functions']],
  u3l5: ['أين يعيش السكان؟ ولماذا؟', ['def-pop', 'def-density', 'factors', 'patterns']],
  u4l1: ['موقع دولة الكويت', ['intro', 'aspects', 'astro-fx', 'compass']],
  u4l3: ['من الحرارة إلى العواصف الترابية', ['temp', 'temp-fx', 'dust-chain']],
  u4l4: ['حدود دولة الكويت عبر الزمن', ['time']],
  u4l5: ['النمو السكاني وتحدياته', ['growth', 'increase', 'growth-fx', 'imbalance']],
  u5l1: ['النزاهة سلوك عملي', ['def', 'forms', 'importance', 'conclusion']],
  u5l2: ['مؤسسات تتكامل لمواجهة الجريمة', ['def', 'goals', 'roles']],
  u5l3: ['جريمة السرقة: الأركان والأنواع', ['def', 'pillars', 'types']],
  u5l4: ['احمِ نفسك من النصب والاحتيال', ['def', 'forms', 'protect']],
  u5l5: ['الأمانة وخيانتها', ['def', 'how', 'forms', 'effects']],
};
const ZOOMS = [[30, 40, 1.18], [70, 55, 1.2], [50, 30, 1.15], [45, 65, 1.2]];
const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();
const first = (t) => { t = clean(t); const m = t.match(/^(.{40,220}?[.،:؛](?=\s|$))/); return m ? m[1] : t.slice(0, 220); };
let zi = 0;
const F = (text, sub, media) => {
  const f = { text: clean(text) };
  if (sub) f.sub = first(sub);
  if (media) { f.media = { src: media.src, alt: media.alt, kind: media.kind, page: media.page }; f.zoom = ZOOMS[zi++ % ZOOMS.length]; }
  f.dur = Math.min(9, 4 + Math.round(((f.sub || '').length + f.text.length) / 35));
  return f;
};
function framesOf(s) {
  if (s.kind === 'definition') return [F(`**${s.term || s.title.replace(/^مفهوم\s*/, '')}**`, s.definition, s.media)];
  if (s.kind === 'items' || s.kind === 'panels') return (s.items || []).map((it) => F(it.title, it.text, it.media || s.media));
  if (s.kind === 'compare') return (s.columns || []).map((c) => F(c.title, (c.points || [])[0], c.media));
  if (s.kind === 'narrative') return [F(s.title, (s.paragraphs || [])[0], s.media)];
  if (s.kind === 'diagram') return (s.nodes || []).map((n) => F(n.text, n.sub));
  if (s.kind === 'timeline') return (s.events || []).map((e) => F(`${e.date} — ${e.title}`, e.text, e.media));
  return [];
}
for (const [id, [title, ids]] of Object.entries(PLANS)) {
  zi = 0;
  const file = `${ROOT}src/content/${id.slice(0, 2)}/${id.slice(2)}.ts`;
  const L = (await import(file)).default;
  if (L.scenes.some((s) => s.id === 'motion-auto')) continue;
  const frames = []; const pages = new Set(); const covers = [];
  for (const sid of ids) {
    const s = L.scenes.find((x) => x.id === sid);
    if (!s) throw new Error(id + ' missing ' + sid);
    frames.push(...framesOf(s));
    [].concat(s.page ?? []).forEach((p) => pages.add(p));
    covers.push(s.title);
  }
  const pg = [...pages].sort((a, b) => a - b);
  const scene = {
    id: 'motion-auto', kind: 'motion', title: 'موشن جرافيك: ' + title, page: pg.length > 1 ? [pg[0], pg[pg.length - 1]] : pg[0],
    frames: frames.slice(0, 12),
    voice: ['شغل الفيديو', 'شغل المقطع', 'الموشن', 'المقطع'],
    notes: 'مقطع موشن جرافيك برمجي مبني من نصوص مشاهد الدرس وصور الكتاب نفسها دون أي إضافة. يمكن تشغيله تلقائيًا أو التنقل بين لقطاته يدويًا.',
    covers: ['ملخص متحرك: ' + covers.join('، ')],
  };
  let src = readFileSync(file, 'utf8');
  const k = src.indexOf("id: 'practice',");
  const a = src.lastIndexOf('    {', k);
  src = src.slice(0, a) + '    ' + JSON.stringify(scene) + ',\n' + src.slice(a);
  writeFileSync(file, src);
  console.log(id, frames.length, 'frames');
}
