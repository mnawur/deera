// الخرائط المتحركة وخريطة الطبقات
// الخريطة الأساسية هي خريطة الكتاب نفسها؛ الطبقات المتحركة تُرسم فوقها بإحداثيات نسبية مأخوذة من مواضع العناصر في خريطة الكتاب، فلا تُخترع مسارات أو حدود.
import gsap from 'gsap';
import type { Scene } from '../core/types';
import { h, icon } from '../core/dom';
import type { Ctx, SceneView } from '../engine/live';
import { revealer, sceneHead, pageTag, s, drawPath } from './util';

export function mapScene(sc: Scene, ctx: Ctx): SceneView {
  const layers = sc.layers || [];
  const box = h('div', { class: 'map-box' });
  const base = h('img', { src: sc.media!.src, alt: sc.media!.alt, class: 'map-base', draggable: 'false' });
  const svg = s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'map-svg' });
  const labels = h('div', { class: 'map-labels' });
  // الكاميرا: طبقة تحمل الخريطة وكل ما فوقها، تتحرك وتقرّب ككاميرا وثائقية
  const cam = h('div', { class: 'map-cam' }, base, svg as any, labels);
  box.append(cam);
  const C = { s: 1, x: 0, y: 0 };
  const MAX = 4;
  const W = () => box.offsetWidth || 1, H = () => box.offsetHeight || 1;
  function clamp(o: { s: number; x: number; y: number }) {
    o.s = Math.max(1, Math.min(MAX, o.s));
    o.x = Math.min(0, Math.max(W() - W() * o.s, o.x));
    o.y = Math.min(0, Math.max(H() - H() * o.s, o.y));
    return o;
  }
  function apply() { cam.style.transform = `translate(${C.x}px, ${C.y}px) scale(${C.s})`; cam.style.setProperty('--inv', String(1 / C.s)); box.classList.toggle('zoomed', C.s > 1.02); }
  function camTo(t: { s: number; x: number; y: number }, dur = 1.4) {
    clamp(t); gsap.killTweensOf(C);
    if (!dur) { Object.assign(C, t); apply(); return; }
    gsap.to(C, { ...t, duration: dur, ease: 'power2.inOut', onUpdate: apply });
  }
  /** تقريب الكاميرا على مستطيل بإحداثيات نسبية (0..100) */
  function focus(x0: number, y0: number, x1: number, y1: number, dur = 1.4, maxS = 2.6) {
    const pad = 14;
    const w = Math.max(x1 - x0 + pad, 12), hh = Math.max(y1 - y0 + pad, 12);
    const sc = Math.max(1, Math.min(maxS, 100 / w, 100 / hh));
    const cx = (x0 + x1) / 2 / 100 * W(), cy = (y0 + y1) / 2 / 100 * H();
    camTo({ s: sc, x: W() / 2 - cx * sc, y: H() / 2 - cy * sc }, dur);
  }
  const fullView = (dur = 1.2) => camTo({ s: 1, x: 0, y: 0 }, dur);
  function layerBox(L: any) {
    const pts: number[][] = [...(L.marks || []).map((m: any) => [m.x, m.y]), ...(L.path?.points || []), ...((L.areas || []).flatMap((a: any) => a.points))];
    if (!pts.length) return null;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
  }

  // التكبير والسحب باليد: عجلة الفأرة، السحب بإصبع أو بالفأرة، التقريب بإصبعين، نقرتان للتقريب أو العودة
  const ptrs = new Map<number, { x: number; y: number }>();
  let dragged = false, pinch0 = 0, start = { s: 1, x: 0, y: 0 }, origin = { x: 0, y: 0 };
  const k = () => box.getBoundingClientRect().width / W();
  const local = (e: { clientX: number; clientY: number }) => { const r = box.getBoundingClientRect(); return { x: (e.clientX - r.left) / k(), y: (e.clientY - r.top) / k() }; };
  function zoomAt(px: number, py: number, ns: number, dur = 0) {
    ns = Math.max(1, Math.min(MAX, ns));
    const wx = (px - C.x) / C.s, wy = (py - C.y) / C.s;
    camTo({ s: ns, x: px - wx * ns, y: py - wy * ns }, dur);
  }
  box.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); const p = local(e); zoomAt(p.x, p.y, C.s * Math.exp(-e.deltaY * 0.0022)); }, { passive: false });
  box.addEventListener('pointerdown', e => {
    if ((e.target as HTMLElement).closest('.map-mark, .map-zoom')) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); dragged = false;
    start = { ...C }; origin = local(e);
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); origin = local({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }); }
    try { box.setPointerCapture(e.pointerId); } catch { }
  });
  box.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0 > 0) { dragged = true; const ns = Math.max(1, Math.min(MAX, start.s * d / pinch0)); const wx = (origin.x - start.x) / start.s, wy = (origin.y - start.y) / start.s; camTo({ s: ns, x: origin.x - wx * ns, y: origin.y - wy * ns }, 0); }
      return;
    }
    const p = local(e); const dx = p.x - origin.x, dy = p.y - origin.y;
    if (Math.hypot(dx, dy) > 6) dragged = true;
    if (dragged && start.s > 1.02) camTo({ s: start.s, x: start.x + dx, y: start.y + dy }, 0);
  });
  const up = (e: PointerEvent) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; if (dragged && C.s > 1.02) e.stopPropagation(); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('dblclick', e => { e.stopPropagation(); const p = local(e); C.s > 1.3 ? fullView(.8) : zoomAt(p.x, p.y, 2.4, .8); });
  const zbtn = (txt: string, label: string, fn: () => void) => { const b = h('button', { type: 'button', class: 'map-zb', 'aria-label': label, title: label, html: txt }); b.addEventListener('click', ev => { ev.stopPropagation(); fn(); }); return b; };
  box.append(h('div', { class: 'map-zoom' },
    zbtn('+', 'تكبير', () => zoomAt(W() / 2, H() / 2, C.s * 1.5, .5)),
    zbtn('−', 'تصغير', () => zoomAt(W() / 2, H() / 2, C.s / 1.5, .5)),
    zbtn(icon('fit', 18) || '⤢', 'الخريطة كاملة', () => fullView(.8)),
    zbtn(icon('lens', 18) || '🔍', 'عدسة المؤرخ', () => ctx.openLens(sc.media!.src, sc.media!.alt, sc.media!.caption))));
  const info = h('div', { class: 'map-info', hidden: true });
  const groups: { g: SVGGElement; lbls: HTMLElement[]; paths: SVGPathElement[]; dots: SVGCircleElement[]; layer: any }[] = [];

  layers.forEach((L, li) => {
    const g = s('g', { class: 'map-layer', 'data-layer': L.id });
    const col = L.color || 'var(--gold)';
    const lbls: HTMLElement[] = []; const paths: SVGPathElement[] = []; const dots: SVGCircleElement[] = [];
    for (const a of L.areas || []) {
      const p = s('polygon', { points: a.points.map(p => p.join(',')).join(' '), fill: a.color || col, 'fill-opacity': .28, stroke: a.color || col, 'stroke-width': .4, 'vector-effect': 'non-scaling-stroke' });
      g.append(p);
    }
    if (L.path) {
      const d = 'M' + L.path.points.map(p => p.join(' ')).join(' L ');
      const p = s('path', { d, fill: 'none', stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke', class: 'map-path' + (L.path.dashed ? ' dashed' : '') });
      g.append(p); paths.push(p);
      const dot = s('circle', { r: 1.1, fill: col, class: 'map-runner' });
      g.append(dot); dots.push(dot);
    }
    svg.append(g);
    for (const m of L.marks || []) {
      const lb = h('button', { class: 'map-mark' + (m.x < 25 ? ' map-mark--flip' : ''), type: 'button', style: { left: m.x + '%', top: m.y + '%', '--c': col } as any }, h('b', { class: 'mm' }, h('i'), h('span', { text: m.label })));
      lb.dataset.layer = L.id;
      lb.addEventListener('click', (e) => { e.stopPropagation(); focus(m.x, m.y, m.x, m.y, 1, 2.2); if (m.text) { info.hidden = false; info.innerHTML = ''; info.append(h('b', { text: m.label }), h('p', { text: m.text })); gsap.fromTo(info, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .35 }); } });
      labels.append(lb); lbls.push(lb);
    }
    groups.push({ g, lbls, paths, dots, layer: L });
  });

  // خريطة الطبقات: أزرار إظهار/إخفاء مستقلة
  const toggles = h('div', { class: 'map-toggles' }, h('span', { class: 'map-tg-title', html: icon('layers', 18) + ' الطبقات' }));
  const vis = layers.map(() => false);
  groups.forEach((G, i) => {
    const b = h('button', { class: 'map-tg', type: 'button', style: { '--c': G.layer.color || 'var(--gold)' } as any, text: G.layer.name });
    b.addEventListener('click', (e) => { e.stopPropagation(); setLayer(i, !vis[i], true); });
    toggles.append(b);
  });
  const replayBtn = h('button', { class: 'map-tg map-replay', type: 'button', html: icon('replay', 18) + ' أعد المسار' });
  replayBtn.addEventListener('click', (e) => { e.stopPropagation(); groups.forEach((G, i) => vis[i] && animate(i)); });
  if (groups.some(G => G.paths.length)) toggles.append(replayBtn);

  function animate(i: number) {
    const G = groups[i];
    const bb = layerBox(G.layer);
    if (bb) {
      const p0 = G.layer.path?.points?.[0];
      if (p0) { focus(p0[0], p0[1], p0[0], p0[1], .9, 2.2); gsap.delayedCall(.9, () => focus(bb[0], bb[1], bb[2], bb[3], 2.6)); }
      else focus(bb[0], bb[1], bb[2], bb[3], 1.4);
    }
    G.paths.forEach((p, k) => {
      const tl = drawPath(p, 3.2);
      const dot = G.dots[k];
      const len = p.getTotalLength();
      const o = { t: 0 };
      gsap.fromTo(o, { t: 0 }, { t: 1, duration: 3.2, ease: 'power2.inOut', onUpdate: () => { const pt = p.getPointAtLength(o.t * len); dot.setAttribute('cx', String(pt.x)); dot.setAttribute('cy', String(pt.y)); } });
    });
    G.lbls.forEach((l, k) => gsap.fromTo(l, { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .5, delay: G.paths.length ? 0.4 + k * (2.8 / Math.max(1, G.lbls.length)) : k * .25, ease: 'back.out(2)' }));
    gsap.fromTo(G.g, { opacity: 0 }, { opacity: 1, duration: .5 });
  }
  function setLayer(i: number, on: boolean, anim: boolean) {
    vis[i] = on;
    const G = groups[i];
    toggles.querySelectorAll('.map-tg')[i]?.classList.toggle('on', on);
    G.g.style.display = on ? '' : 'none';
    G.lbls.forEach(l => (l.style.display = on ? '' : 'none'));
    if (on && anim) animate(i);
    if (on && !anim) { G.paths.forEach(p => { p.style.strokeDasharray = ''; p.style.strokeDashoffset = '0'; }); G.lbls.forEach(l => gsap.set(l, { opacity: 1, scale: 1 })); gsap.set(G.g, { opacity: 1 }); }
  }

  const legend = sc.approximate ? h('div', { class: 'map-approx', text: 'تنبيه: مواضع الطبقات المتحركة تقريبية فوق خريطة الكتاب' }) : null;
  const el = h('section', {},
    sceneHead(sc, ctx),
    h('div', { class: 'map-wrap' }, box, h('aside', { class: 'map-side' }, toggles, info, ...(sc.paragraphs || []).map((p, i) => h('p', { class: 'map-p', 'data-step': i + 1, text: p })))),
    sc.media?.caption ? h('div', { class: 'map-cap', text: sc.media.caption }) : null,
    legend, pageTag(sc));
  const rv = revealer(el);
  const nPar = sc.paragraphs?.length || 0;
  // المراحل: كل طبقة مرحلة (بترتيبها) ثم الفقرات
  const steps = layers.length + 0;
  let lastStep = -1;
  
  return {
    el, steps: Math.max(steps, nPar),
    show(st, inst) {
      rv(st, inst);
      layers.forEach((L, i) => {
        const want = (L.visible ?? false) || i < st;
        if (want !== vis[i]) setLayer(i, want, !inst && i === st - 1);
        else if (!want) setLayer(i, false, false);
      });
      if (st === 0 || inst) fullView(inst ? 0 : 1);
      else if (st > layers.length && lastStep <= layers.length) fullView();
      lastStep = st;
    },
    action(name) {
      if (name === 'map') { layers.forEach((_, i) => setLayer(i, true, false)); fullView(); return true; }
      if (name === 'replay') { replayBtn.click(); return true; }
      return false;
    },
  };
}
