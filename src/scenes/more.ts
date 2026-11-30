// الخط الزمني (آلة الزمن)، الرسوم البيانية، المقارنات (قبل وبعد)، الجداول
import gsap from 'gsap';
import type { Scene } from '../core/types';
import { h } from '../core/dom';
import { toAr } from '../content/curriculum';
import type { Ctx, SceneView } from '../engine/live';
import { revealer, sceneHead, pageTag, img, s, drawPath, rich } from './util';

export function timelineScene(sc: Scene, ctx: Ctx): SceneView {
  const ev = sc.events || [];
  const track = h('div', { class: 'tl-track' });
  const line = s('svg', { class: 'tl-line', viewBox: '0 0 1000 10', preserveAspectRatio: 'none' });
  const lp = s('path', { d: 'M1000 5 L0 5' }); line.append(lp);
  track.append(line as any);
  const detail = h('div', { class: 'tl-detail' });
  const nodes = ev.map((e, i) => {
    const n = h('button', { class: 'tl-ev', type: 'button', 'data-step': i + 1, style: { '--i': i, '--n': ev.length } as any },
      h('span', { class: 'tl-date', text: e.date }), h('i', { class: 'tl-dot' }), h('span', { class: 'tl-name', text: e.title }));
    n.addEventListener('click', (x) => { x.stopPropagation(); select(i); });
    track.append(n);
    return n;
  });
  function select(i: number) {
    nodes.forEach((n, k) => n.classList.toggle('sel', k === i));
    const e = ev[i]; detail.innerHTML = '';
    if (!e) return;
    detail.append(h('div', { class: 'tl-d-date', text: e.date }), h('h3', { text: e.title }), e.text ? rich(e.text, 'p') : '', e.media ? img(e.media, ctx, 'tl-fig') : '');
    gsap.fromTo(detail, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .5 });
  }
  const el = h('section', {}, sceneHead(sc, ctx, 'آلة الزمن'), track, detail, pageTag(sc));
  const rv = revealer(el);
  let drawn = false;
  return {
    el, steps: ev.length,
    show(st, inst) { rv(st, inst); if (!drawn && !inst) { drawn = true; drawPath(lp as any, 1.6); } select(st - 1); },
    leave() { drawn = false; },
  };
}

export function chartScene(sc: Scene, ctx: Ctx): SceneView {
  const c = sc.chart!;
  const max = Math.max(...c.data.map(d => d.value));
  const bars = h('div', { class: 'ch-bars ch-t-' + c.type });
  c.data.forEach((d, i) => {
    const b = h('div', { class: 'ch-bar', 'data-step': i + 1 },
      h('div', { class: 'ch-val', text: toAr(d.value.toLocaleString('en')) + (c.unit ? ' ' + c.unit : '') }),
      h('div', { class: 'ch-fill', style: { height: (d.value / max * 100) + '%' } }),
      h('div', { class: 'ch-label', text: d.label }));
    bars.append(b);
  });
  const el = h('section', {}, sceneHead(sc, ctx), h('div', { class: 'ch-wrap' }, bars, ...(sc.paragraphs || []).map(p => rich(p, 'p', 'ch-note'))), c.source ? h('div', { class: 'ch-src', text: c.source }) : null, pageTag(sc));
  const rv = revealer(el, { from: { y: 0 } });
  return {
    el, steps: c.data.length,
    show(st, inst) {
      rv(st, inst);
      bars.querySelectorAll<HTMLElement>('.ch-bar').forEach((b, i) => {
        const f = b.querySelector<HTMLElement>('.ch-fill')!;
        if (i + 1 === st && !inst) gsap.fromTo(f, { scaleY: 0 }, { scaleY: 1, transformOrigin: 'bottom', duration: 1, ease: 'power3.out' });
      });
    },
  };
}

export function compareScene(sc: Scene, ctx: Ctx): SceneView {
  const cols = sc.columns || [];
  let k = 1;
  const grid = h('div', { class: 'cmp cmp-n' + cols.length });
  const maxPts = Math.max(0, ...cols.map(c => c.points.length));
  const colEls = cols.map(c => {
    const ce = h('div', { class: 'cmp-col' }, h('h3', { class: 'cmp-h', 'data-step': 0, text: c.title }), c.media ? img(c.media, ctx, 'cmp-fig') : null, h('ul', { class: 'cmp-ul' }));
    grid.append(ce); return ce;
  });
  // النقاط تظهر صفًّا صفًّا عبر الأعمدة لتسهيل المقارنة
  for (let r = 0; r < maxPts; r++) {
    cols.forEach((c, ci) => { if (c.points[r]) { const li = rich(c.points[r], 'div', 'cmp-li'); li.dataset.step = String(k); colEls[ci].querySelector('.cmp-ul')!.append(li); } });
    k++;
  }
  let slider: HTMLElement | null = null;
  if (sc.extra?.before && sc.extra?.after) {
    // قبل وبعد: شريط سحب تفاعلي
    const after = h('img', { src: sc.extra.after.src, alt: sc.extra.after.alt });
    const beforeWrap = h('div', { class: 'ba-before' }, h('img', { src: sc.extra.before.src, alt: sc.extra.before.alt }));
    const handle = h('div', { class: 'ba-handle' });
    slider = h('div', { class: 'ba', 'data-step': k++ }, after, beforeWrap, handle,
      h('span', { class: 'ba-l ba-l1', text: sc.extra.before.caption || 'قبل' }), h('span', { class: 'ba-l ba-l2', text: sc.extra.after.caption || 'بعد' }));
    const set = (x: number) => { const r = slider!.getBoundingClientRect(); const p = Math.max(0, Math.min(1, (x - r.left) / r.width)); beforeWrap.style.width = p * 100 + '%'; handle.style.left = p * 100 + '%'; };
    let drag = false;
    slider.addEventListener('pointerdown', e => { drag = true; slider!.setPointerCapture(e.pointerId); set(e.clientX); e.stopPropagation(); });
    slider.addEventListener('pointermove', e => drag && set(e.clientX));
    slider.addEventListener('pointerup', () => (drag = false));
    slider.addEventListener('click', e => e.stopPropagation());
  }
  const el = h('section', {}, sceneHead(sc, ctx), grid, slider, ...(sc.paragraphs || []).map(p => { const e = rich(p, 'p', 'cmp-foot'); e.dataset.step = String(k++); return e; }), pageTag(sc));
  return { el, steps: k - 1, show: revealer(el) };
}

export function tableScene(sc: Scene, ctx: Ctx): SceneView {
  const t = sc.table!;
  const table = h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ...t.head.map(x => h('th', { text: x })))),
    h('tbody', {}, ...t.rows.map((r, i) => h('tr', { 'data-step': i + 1 }, ...r.map(c => h('td', {}, rich(c, 'span')))))));
  const el = h('section', {}, sceneHead(sc, ctx), h('div', { class: 'tbl-wrap' }, table), ...(sc.paragraphs || []).map(p => rich(p, 'p', 'tbl-foot')), pageTag(sc));
  return { el, steps: t.rows.length, show: revealer(el) };
}

/**
 * بطاقة حاكم/قائد: الاسم واللقب، شريط زمني يُظهر فترة الحكم على محور مشترك (من تواريخ الكتاب)،
 * ثم الوصف وأهم الأحداث بالتتابع، مع بطاقة الكتاب الأصلية للتكبير.
 * extra: { order, name, alias, from, to, axis:[a,b], others?: [from,to][], desc, events: string[] }
 */
export function rulerScene(sc: Scene, ctx: Ctx): SceneView {
  const x = sc.extra || {};
  const [a, b] = x.axis || [x.from, x.to];
  const pct = (y: number) => ((y - a) / (b - a)) * 100;
  const bar = h('div', { class: 'rl-axis' });
  for (const [f, t] of x.others || []) bar.append(h('i', { class: 'rl-other', style: { insetInlineStart: pct(f) + '%', width: (pct(t) - pct(f)) + '%' } }));
  const seg = h('i', { class: 'rl-seg', style: { insetInlineStart: pct(x.from) + '%', width: (pct(x.to) - pct(x.from)) + '%' } });
  bar.append(seg, h('span', { class: 'rl-a', text: toAr(a) + 'م' }), h('span', { class: 'rl-b', text: toAr(b) + 'م' }));
  let k = 1;
  const evs = h('ol', { class: 'rl-evs' }, ...(x.events || []).map((e: string, i: number) => { const li = h('li', { 'data-step': k++ }, h('b', { text: toAr(i + 1) })); li.append(rich(e, 'span')); return li; }));
  const cards = x.cards ? h('div', { class: 'rl-cards' }, ...x.cards.map((c: any, i: number) => {
    const el = h('figure', { class: 'rl-c', 'data-step': k++ }, h('b', { text: toAr(i + 1) }), c.media ? img(c.media, ctx, 'rl-cfig') : null);
    el.append(rich(c.text, 'figcaption'));
    return el;
  })) : null;
  const card = h('div', { class: 'rl-card' },
    x.order ? h('div', { class: 'rl-order', text: x.order }) : null,
    h('h2', { class: 'rl-name', text: x.name }),
    x.alias ? h('div', { class: 'rl-alias', text: x.alias }) : null,
    h('div', { class: 'rl-dates', text: x.datesText || `(${toAr(x.from)}م – ${toAr(x.to)}م)` }),
    x.noAxis ? null : bar,
    x.desc ? rich(x.desc, 'p', 'rl-desc') : null,
    ((x.events || []).length || x.eventsTitle || x.cards) ? h('div', { class: 'rl-evh', text: x.eventsTitle || 'أهم الأحداث في عهده' }) : null,
    evs, cards);
  const fig = sc.media ? img(sc.media, ctx, 'rl-fig') : null;
  const el = h('section', {}, h('div', { class: 'rl-kicker', text: sc.title }), h('div', { class: 'rl-wrap' }, card, fig ? h('div', { class: 'rl-side' }, fig, h('div', { class: 'rl-hint', text: x.hint || 'بطاقة الكتاب — اضغط للتكبير' })) : null), pageTag(sc));
  const rv = revealer(el);
  return {
    el, steps: k - 1,
    show(st, inst) { rv(st, inst); },
    enter() { gsap.fromTo(seg, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'power2.out', delay: .3 }); },
  };
}

/** محاكاة الكثافة السكانية: السكان ÷ المساحة بأرقام افتراضية يحركها المعلم */
export function densityScene(sc: Scene, _ctx: Ctx): SceneView {
  const x = sc.extra || {};
  let pop = x.pop ?? 120, area = x.area ?? 12;
  const grid = h('div', { class: 'dn-grid' });
  const out = h('div', { class: 'dn-out' });
  const level = h('div', { class: 'dn-level' });
  const mkRange = (label: string, min: number, max: number, val: number, on: (v: number) => void) => {
    const v = h('b', { text: toAr(val) });
    const r = h('input', { type: 'range', min: String(min), max: String(max), value: String(val), class: 'dn-range', 'aria-label': label }) as HTMLInputElement;
    r.addEventListener('input', () => { v.textContent = toAr(+r.value); on(+r.value); });
    return h('label', { class: 'dn-ctl' }, h('span', { text: label }), r, v);
  };
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const draw = () => {
    grid.replaceChildren(); seed = 7;
    const cols = Math.min(area, 6);
    grid.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    const cells: HTMLElement[] = [];
    for (let i = 0; i < area; i++) { const c = h('div', { class: 'dn-cell' }); cells.push(c); grid.append(c); }
    for (let p = 0; p < pop; p++) {
      const c = cells[p % area];
      c.append(h('i', { style: { left: (6 + rnd() * 88) + '%', top: (6 + rnd() * 88) + '%' } }));
    }
    const d = pop / area;
    out.replaceChildren(h('span', { text: 'الكثافة السكانية = ' }), h('b', { text: toAr(pop) }), h('span', { text: ' ÷ ' }), h('b', { text: toAr(area) }), h('span', { text: ' = ' }), h('strong', { text: toAr(Math.round(d * 10) / 10) }), h('span', { text: ' فردًا لكل وحدة مساحة' }));
    level.textContent = d >= (x.high ?? 15) ? 'تركز كبير للسكان مقارنة بالمساحة' : d <= (x.low ?? 5) ? 'عدد قليل من السكان مقارنة بالمساحة' : 'تركز متوسط';
    level.className = 'dn-level ' + (d >= (x.high ?? 15) ? 'hi' : d <= (x.low ?? 5) ? 'lo' : 'mid');
  };
  const ctl = h('div', { class: 'dn-ctls' },
    mkRange('عدد السكان', 10, 300, pop, v => { pop = v; draw(); }),
    mkRange('المساحة (وحدات)', 1, 24, area, v => { area = v; draw(); }),
    out, level,
    h('p', { class: 'dn-note', text: x.note || 'أرقام افتراضية للتوضيح فقط، والمعادلة من مفهوم الكتاب.' }));
  draw();
  const el = h('section', {}, sceneHead(sc, _ctx), h('div', { class: 'dn-wrap' }, ctl, grid), pageTag(sc));
  return { el, steps: 0, show() {}, enter() { gsap.from(grid.querySelectorAll('i'), { scale: 0, duration: .4, stagger: .004 }); } };
}
