import { beforeAfterScene } from './beforeafter';
import { storyScene } from './story';
// مُخرِجات المشاهد — كل نوع معلومة يُعرض بالأسلوب الأنسب له
import gsap from 'gsap';
import type { Scene } from '../core/types';
import { h, icon } from '../core/dom';
import { toAr, ORDINAL, ORDINAL_M } from '../content/curriculum';
import type { Ctx, SceneView } from '../engine/live';
import { revealer, sceneHead, pageTag, img, kenBurns, answerBlock, showAllAnswers, drawPath, s, rich } from './util';
import { questionView } from './challenge';
import { mapScene } from './map';
import { diagramScene } from './diagram';
import { motionScene } from './motion';
import { timelineScene, chartScene, compareScene, tableScene, rulerScene, densityScene } from './more';

type R = (sc: Scene, ctx: Ctx) => SceneView;

const answersAction = (el: HTMLElement) => (name: string) => {
  if (name === 'answer') { showAllAnswers(el, true); return true; }
  if (name === 'hideAnswer') { showAllAnswers(el, false); return true; }
  return false;
};

/** ١. الافتتاحية البصرية */
const opening: R = (sc, ctx) => {
  const L = ctx.lesson;
  const bg = h('div', { class: 'op-bg' });
  if (sc.media) bg.append(h('img', { src: sc.media.src, alt: sc.media.alt }));
  const el = h('section', { style: { '--uc': ctx.unitColor } as any },
    bg,
    h('div', { class: 'op-shade' }),
    h('div', { class: 'op-body' },
      h('div', { class: 'op-unit', 'data-step': 0, text: `الوحدة التعلمية ${ORDINAL[L.unit]}` }),
      h('div', { class: 'op-no', 'data-step': 0, text: L.no ? `الدرس ${ORDINAL_M[L.no]}` : '' }),
      h('h1', { class: 'op-title', 'data-step': 0, text: sc.title || L.title }),
      sc.lead ? h('p', { class: 'op-lead', 'data-step': 1, text: sc.lead }) : null,
      h('div', { class: 'op-pages', 'data-step': 0, text: `صفحات الكتاب ${toAr(L.pages[0])}–${toAr(L.pages[1])}` }),
    ),
    sc.media?.kind === 'illustration' ? h('span', { class: 'fig-badge fig-badge--op', text: 'رسم توضيحي من الكتاب' }) : null,
  );
  const show = revealer(el);
  let kb: gsap.core.Tween | null = null;
  return {
    el, steps: sc.lead ? 1 : 0, show,
    enter() { const im = bg.querySelector('img'); if (im) kb = kenBurns(im as HTMLElement, 1.02, 1.14, 26); },
    leave() { kb?.kill(); },
  };
};

/** ٢. سنتعلم في هذا الدرس */
const objectives: R = (sc, ctx) => {
  const list = h('ol', { class: 'obj-list' }, ...ctx.lesson.learn.map((t, i) => h('li', { 'data-step': i + 1 }, h('span', { class: 'obj-n', text: toAr(i + 1) }), h('span', { text: t }))));
  const el = h('section', {},
    sc.media ? h('div', { class: 'obj-media' }, img(sc.media, ctx, 'fig--cover')) : null,
    h('div', { class: 'obj-body' }, sceneHead(sc, ctx), list),
    pageTag(sc));
  return { el, steps: ctx.lesson.learn.length, show: revealer(el) };
};

/** ٣. سرد/تمهيد: فقرات تظهر واحدة تلو الأخرى مع صورة وآية */
const narrative: R = (sc, ctx) => {
  let n = 0;
  const body = h('div', { class: 'nar-body' });
  for (const p of sc.paragraphs || []) {
    if (p === '{verse}' && sc.verse) {
      body.append(h('blockquote', { class: 'verse', 'data-step': n++ }, h('span', { class: 'verse-text', text: `﴿${sc.verse.text}﴾` }), h('cite', { text: sc.verse.ref })));
    } else { const e = rich(p, 'p', 'nar-p'); e.dataset.step = String(n++); body.append(e); }
  }
  const rect = !!sc.media && (sc.extra?.rect ?? ['infographic', 'map', 'document', 'chart'].includes(sc.media.kind || ''));
  const media = sc.media ? img(sc.media, ctx, 'nar-fig' + (rect ? ' nar-fig--rect' : '')) : null;
  const el = h('section', { class: sc.media ? 'has-media' : '' },
    h('div', { class: 'nar-text' }, sceneHead(sc, ctx), body),
    media ? h('div', { class: 'nar-media' }, media) : null,
    pageTag(sc));
  let kb: any;
  return {
    el, steps: Math.max(0, n - 1), show: revealer(el),
    enter() { const im = media?.querySelector('img'); if (im) kb = kenBurns(im as HTMLElement, 1, 1.08, 20); },
    leave() { kb?.kill(); },
  };
};

/** ٤. تعريف مصطلح: المصطلح أولًا، ثم التعريف بخط واضح مع خط ذهبي يُرسم */
const definition: R = (sc, ctx) => {
  const line = s('path', { d: 'M1180 10 C 900 2, 500 18, 20 8', class: 'def-line' });
  const svg = s('svg', { viewBox: '0 0 1200 20', class: 'def-svg', preserveAspectRatio: 'none' }); svg.append(line);
  const el = h('section', {},
    h('div', { class: 'def-wrap' },
      sceneHead(sc, ctx),
      h('div', { class: 'def-term', 'data-step': 0, text: sc.term }),
      h('div', { class: 'def-rule', 'data-step': 1 }, svg as any),
      (() => { const p = rich(sc.definition || '', 'p', 'def-text'); p.dataset.step = '1'; return p; })(),
      ...(sc.paragraphs || []).map((p, i) => { const e = rich(p, 'p', 'def-note'); e.dataset.step = String(2 + i); return e; }),
    ),
    sc.media ? h('div', { class: 'def-media', 'data-step': 0 }, img(sc.media, ctx)) : null,
    pageTag(sc));
  const rv = revealer(el);
  return {
    el, steps: 1 + (sc.paragraphs?.length || 0),
    show(st, inst) { rv(st, inst); if (st >= 1 && !inst && !line.dataset.drawn) { line.dataset.drawn = '1'; drawPath(line as any, 1.4); } if (st < 1) delete line.dataset.drawn; },
  };
};

/** ٥. لوحات الإنفوجرافيك: كل لوحة من الكتاب تظهر منفردة، ويُكتب نصها بخط واضح أسفلها */
const panels: R = (sc, ctx) => {
  const items = sc.items || [];
  const row = h('div', { class: 'pan-row pan-n' + items.length });
  items.forEach((it, i) => {
    const card = h('article', { class: 'pan', 'data-step': i + 1, 'data-from': JSON.stringify({ y: 40, scale: .94 }) },
      h('div', { class: 'pan-num', text: toAr(i + 1) }),
      it.media ? img(it.media, ctx, 'pan-fig') : null,
      h('h3', { class: 'pan-title', text: it.title }),
      it.text ? rich(it.text, 'p', 'pan-text') : null,
      it.sub ? h('ul', { class: 'pan-sub' }, ...it.sub.map(x => h('li', { text: x }))) : null,
    );
    card.addEventListener('click', () => focusToggle(row, card));
    row.append(card);
  });
  const el = h('section', {}, sceneHead(sc, ctx), row, pageTag(sc));
  return { el, steps: items.length, show: revealer(el) };
};

/** إبراز عنصر وتعتيم إخوته */
function focusToggle(parent: HTMLElement, el: HTMLElement) {
  const on = el.classList.contains('is-focus');
  parent.querySelectorAll('.is-focus').forEach(x => x.classList.remove('is-focus'));
  parent.classList.toggle('has-focus', !on);
  if (!on) el.classList.add('is-focus');
}

/** ٦. عناصر مصوّرة (مثل أركان الحدث: الزمان والمكان والشخصيات) */
const items: R = (sc, ctx) => {
  const its = sc.items || [];
  const grid = h('div', { class: 'it-grid it-' + (sc.layout || 'row') + ' it-n' + its.length });
  its.forEach((it, i) => {
    const card = h('article', { class: 'it', 'data-step': i + 1 },
      it.media ? img(it.media, ctx, 'it-fig') : null,
      h('h3', { class: 'it-title', text: it.title }),
      it.text ? rich(it.text, 'p', 'it-text') : null,
      it.sub ? h('ul', { class: 'it-sub' }, ...it.sub.map(x => h('li', { text: x }))) : null,
      it.q ? h('div', { class: 'it-q', text: it.q }) : null,
    );
    card.addEventListener('click', () => focusToggle(grid, card));
    grid.append(card);
  });
  const extra = (sc.paragraphs || []).map((p, i) => { const e = rich(p, 'p', 'it-foot'); e.dataset.step = String(its.length + 1 + i); return e; });
  const el = h('section', {}, sceneHead(sc, ctx), grid, ...extra, pageTag(sc));
  return { el, steps: its.length + extra.length, show: revealer(el) };
};

/** ٧. شاهد من دولة الكويت: صورة الكتاب + نص على رق + سؤال واستنتاج */
const shahed: R = (sc, ctx) => {
  let n = 0;
  const scroll = h('div', { class: 'sh-scroll' });
  for (const p of sc.paragraphs || []) { const e = rich(p, 'p', 'sh-p'); e.dataset.step = String(n++); scroll.append(e); }
  for (const q of sc.questions || []) {
    const box = h('div', { class: 'sh-q', 'data-step': n++ }, h('div', { class: 'sh-qq', text: q.q }));
    const a = answerBlock(q); if (a) box.append(a);
    scroll.append(box);
  }
  const media = sc.media ? img(sc.media, ctx, 'sh-fig' + (sc.extra?.contain ? ' fig--contain' : '')) : null;
  const el = h('section', {},
    h('div', { class: 'sh-badge' }, h('span', { text: 'شاهد من دولة الكويت' })),
    media ? h('div', { class: 'sh-media' }, media) : null,
    h('div', { class: 'sh-text' }, h('h2', { class: 'sc-title', text: sc.title }), scroll),
    pageTag(sc));
  let kb: any;
  return {
    el, steps: Math.max(0, n - 1), show: revealer(el), action: answersAction(el),
    enter() { const im = media?.querySelector('img'); if (im) kb = kenBurns(im as HTMLElement, 1, 1.1, 24); }, leave() { kb?.kill(); },
  };
};

/** ٨. الممارسات والأنشطة والتقويم: سؤال لكل مرحلة، والإجابات مخفية حتى يقرر المعلم */
const activities: R = (sc, ctx) => {
  const qs = sc.questions || [];
  const list = h('div', { class: 'act-list act-n' + qs.length });
  qs.forEach((q, i) => { const v = questionView(q, i); v.dataset.step = String(i + 1); list.append(v); });
  const el = h('section', {}, sceneHead(sc, ctx), list, pageTag(sc));
  const rv = revealer(el);
  return {
    el, steps: qs.length,
    show(st, inst) {
      rv(st, inst);
      // تمرير تلقائي إلى آخر سؤال ظاهر
      const last = list.querySelector<HTMLElement>(`[data-step="${st}"]`);
      if (last && !inst) list.scrollTo({ top: last.offsetTop - list.offsetTop - 10, behavior: 'smooth' });
    },
    action: answersAction(el),
  };
};

/** ٩. الملخص البصري: خريطة مفاهيم للدرس تتفرع من العنوان */
const summary: R = (sc, ctx) => {
  const its = sc.items || [];
  const W = 1500, H = 700, cx = W / 2, cy = H / 2;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sum-svg' });
  const wrap = h('div', { class: 'sum-wrap' }, svg as any);
  const core = h('div', { class: 'sum-core', 'data-step': 0, text: sc.term || ctx.lesson.title });
  core.style.left = (cx / W * 100) + '%'; core.style.top = (cy / H * 100) + '%';
  wrap.append(core);
  const n = its.length;
  const lines: SVGPathElement[] = [];
  its.forEach((it, i) => {
    const ang = Math.PI / 2 + (i / n) * Math.PI * 2; // يبدأ من الأعلى
    const rx = 520, ry = 255;
    const x = cx + Math.cos(ang) * rx * -1, y = cy - Math.sin(ang) * ry;
    const p = s('path', { d: `M${cx} ${cy} Q ${(cx + x) / 2} ${cy} ${x} ${y}`, class: 'sum-line' });
    p.dataset.step = String(i + 1); svg.append(p); lines.push(p);
    const node = h('div', { class: 'sum-node', 'data-step': i + 1 }, h('b', { text: it.title }), ...(it.sub || []).map(t => h('span', { text: t })));
    node.style.left = (x / W * 100) + '%'; node.style.top = (y / H * 100) + '%';
    wrap.append(node);
  });
  const el = h('section', {}, sceneHead(sc, ctx), wrap, pageTag(sc));
  const rv = revealer(el);
  return {
    el, steps: n, show(st, inst) {
      rv(st, inst);
      lines.forEach((l, i) => { if (i + 1 === st && !inst) drawPath(l, .8); else if (i + 1 <= st) { l.style.strokeDasharray = ''; l.style.strokeDashoffset = '0'; } });
    },
  };
};

/** ١٠. مراجع صفحات الكتاب */
const references: R = (sc, ctx) => {
  const rows = (sc.items || []).map((it, i) => h('li', { 'data-step': 0 }, h('span', { class: 'ref-p', text: it.tag || '' }), h('span', { text: it.title })));
  const el = h('section', {},
    h('div', { class: 'ref-wrap' }, sceneHead(sc, ctx), h('ul', { class: 'ref-list' }, ...rows),
      h('div', { class: 'ref-sign' }, h('span', { text: 'المصدر: كتاب «دولة الكويت: المسيرة والكيان» — الصف العاشر، الفصل الدراسي الأول، الطبعة الأولى ٢٠٢٦–٢٠٢٧م' }))));
  return { el, steps: 0, show: revealer(el) };
};

/** معايير الوحدة ومؤشراتها */
const standards: R = (sc, ctx) => {
  let n = 0;
  const body = h('div', { class: 'std-body' });
  for (const it of sc.items || []) {
    body.append(h('div', { class: 'std', 'data-step': n++ }, h('div', { class: 'std-field', text: it.tag || '' }), h('div', { class: 'std-text', text: it.title }), it.text ? h('div', { class: 'std-ind', text: it.text }) : null));
  }
  const el = h('section', {}, sceneHead(sc, ctx), body, pageTag(sc));
  return { el, steps: Math.max(0, n - 1), show: revealer(el) };
};

/** عدسة المؤرخ داخل مشهد: صورة/وثيقة مع نقاط تحليل تظهر بالتتابع */
const lens: R = (sc, ctx) => {
  const m = sc.media!;
  const stage = h('div', { class: 'lens-stage' });
  const im = h('img', { src: m.src, alt: m.alt });
  stage.append(im);
  const its = sc.items || [];
  const notes = h('ol', { class: 'lens-notes' });
  its.forEach((it, i) => {
    const [x, y] = (it.tag || '50,50').split(',').map(Number);
    const pin = h('button', { class: 'lens-pin', type: 'button', 'data-step': i + 1, text: toAr(i + 1), style: { left: x + '%', top: y + '%' } });
    pin.addEventListener('click', (e) => { e.stopPropagation(); zoomTo(x, y); });
    stage.append(pin);
    notes.append(h('li', { 'data-step': i + 1 }, h('b', { text: it.title }), it.text ? h('span', { text: ' ' + it.text }) : null));
  });
  let zoomed = false;
  function zoomTo(x: number, y: number) {
    zoomed = true;
    gsap.to(im, { scale: 2.2, transformOrigin: `${x}% ${y}%`, duration: 1, ease: 'power2.inOut' });
  }
  function reset() { zoomed = false; gsap.to(im, { scale: 1, duration: .8, ease: 'power2.inOut' }); }
  im.addEventListener('click', () => zoomed ? reset() : ctx.openLens(m.src, m.alt, m.caption));
  const el = h('section', {}, sceneHead(sc, ctx), h('div', { class: 'lens-wrap' }, stage, notes), m.caption ? h('div', { class: 'lens-cap', text: m.caption }) : null, pageTag(sc));
  const rv = revealer(el);
  return {
    el, steps: its.length, show(st, inst) {
      rv(st, inst);
      if (st === 0) reset();
      else { const [x, y] = (its[st - 1].tag || '50,50').split(',').map(Number); if (!inst) zoomTo(x, y); }
    },
  };
};

/** مشروع الوحدة */
const project: R = (sc, ctx) => {
  let n = 0;
  const body = h('div', { class: 'proj-body' });
  for (const p of sc.paragraphs || []) { const e = rich(p, 'p', 'proj-p'); e.dataset.step = String(n++); body.append(e); }
  for (const it of sc.items || []) {
    body.append(h('div', { class: 'proj-block', 'data-step': n++ }, h('h3', { text: it.title }), it.text ? rich(it.text, 'p') : null, it.sub ? h('ul', {}, ...it.sub.map(x => h('li', { text: x }))) : null));
  }
  const el = h('section', {}, sceneHead(sc, ctx), sc.media ? h('div', { class: 'proj-media' }, img(sc.media, ctx)) : null, body, pageTag(sc));
  return { el, steps: Math.max(0, n - 1), show: revealer(el) };
};

export const RENDERERS: Partial<Record<Scene['kind'], R>> = {
  opening, objectives, narrative, definition, panels, items, shahed,
  activities, quiz: activities, summary, references, standards, lens, project,
  map: mapScene, diagram: diagramScene, motion: motionScene,
  timeline: timelineScene, chart: chartScene, compare: compareScene, table: tableScene, ruler: rulerScene, density: densityScene, story: storyScene, beforeafter: beforeAfterScene,
};
