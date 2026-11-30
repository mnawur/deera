// المخططات التعليمية: الأسباب والنتائج، خرائط المفاهيم، المخططات السهمية، الدورات، الأشجار
import gsap from 'gsap';
import type { Scene } from '../core/types';
import { h } from '../core/dom';
import type { Ctx, SceneView } from '../engine/live';
import { revealer, sceneHead, pageTag, s, drawPath, rich } from './util';

export function diagramScene(sc: Scene, ctx: Ctx): SceneView {
  const nodes = sc.nodes || [];
  const style = sc.diagramStyle || 'flow';
  const wrap = h('div', { class: 'dg dg--' + style + ' dg-n' + nodes.length });
  const svg = s('svg', { class: 'dg-svg' });
  const defs = s('defs');
  const mk = s('marker', { id: 'arr-' + sc.id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' });
  mk.append(s('path', { d: 'M0 0 L10 5 L0 10 z', fill: 'var(--gold)' }));
  defs.append(mk); svg.append(defs);
  wrap.append(svg as any);
  const order = nodes.map(n => n.id);
  const els: Record<string, HTMLElement> = {};

  const col = (cls: string) => h('div', { class: 'dg-col ' + cls });
  let containers: Record<string, HTMLElement> = {};
  if (style === 'cause-effect') {
    containers = { cause: col('dg-causes'), core: col('dg-core'), effect: col('dg-effects') };
    wrap.append(containers.cause, containers.core, containers.effect);
    if (nodes.some(n => n.kind === 'cause')) containers.cause.append(h('div', { class: 'dg-colhead', text: sc.extra?.causeLabel || 'الأسباب' }));
    else containers.cause.style.flex = '0 0 0';
    if (nodes.some(n => n.kind === 'effect')) containers.effect.append(h('div', { class: 'dg-colhead', text: sc.extra?.effectLabel || 'النتائج' }));
  } else if (style === 'concept' || style === 'tree') {
    containers = { core: col('dg-core'), ring: col('dg-ring') };
    wrap.append(containers.core, containers.ring);
  } else {
    containers = { flow: col('dg-flow') };
    wrap.append(containers.flow);
  }
  nodes.forEach((n, i) => {
    const e = h('div', { class: 'dg-node dg-node--' + (n.kind || 'step'), 'data-step': i + (style === 'concept' || style === 'tree' ? 0 : 1) },
      rich(n.text, 'div', 'dg-t'), n.sub ? rich(n.sub, 'div', 'dg-sub') : null);
    if (style === 'concept' || style === 'tree') { if (n.kind === 'core') { e.dataset.step = '0'; containers.core.append(e); } else containers.ring.append(e); }
    else if (style === 'cause-effect') (n.kind === 'cause' ? containers.cause : n.kind === 'effect' ? containers.effect : containers.core).append(e);
    else containers.flow.append(e);
    els[n.id] = e;
    e.addEventListener('click', () => { e.classList.toggle('is-focus'); });
  });
  // إعادة ترقيم المراحل لتبدأ من 1 لغير العقدة المركزية
  let k = 1;
  nodes.forEach(n => { els[n.id].dataset.step = n.kind === 'core' && style !== 'flow' ? '0' : String(k++); });
  const edges = sc.edges || (style === 'flow' || style === 'cycle' ? order.slice(1).map((id, i) => [order[i], id] as [string, string]).concat(style === 'cycle' ? [[order[order.length - 1], order[0]]] : []) : []);
  const paths: { p: SVGPathElement; to: string }[] = [];

  function layout() {
    svg.querySelectorAll('path.dg-edge').forEach(p => p.remove());
    paths.length = 0;
    const W = wrap.offsetWidth, H = wrap.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const rect = (e: HTMLElement) => { let x = 0, y = 0, n: HTMLElement | null = e; while (n && n !== wrap) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent as HTMLElement; } return { x, y, w: e.offsetWidth, hh: e.offsetHeight }; };
    for (const [a, b] of edges) {
      const A = els[a], B = els[b]; if (!A || !B) continue;
      const ra = rect(A), rb = rect(B);
      const ac = { x: ra.x + ra.w / 2, y: ra.y + ra.hh / 2 }, bc = { x: rb.x + rb.w / 2, y: rb.y + rb.hh / 2 };
      const clip = (r: any, c: any, t: any) => { const dx = t.x - c.x, dy = t.y - c.y; const sx = Math.abs(dx) > 0 ? (r.w / 2 + 6) / Math.abs(dx) : Infinity; const sy = Math.abs(dy) > 0 ? (r.hh / 2 + 6) / Math.abs(dy) : Infinity; const m = Math.min(sx, sy, 1); return { x: c.x + dx * m, y: c.y + dy * m }; };
      const p1 = clip(ra, ac, bc), p2 = clip(rb, bc, ac);
      const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const d = style === 'cycle' ? `M${p1.x} ${p1.y} Q ${mx + (my - H / 2) * .25} ${my - (mx - W / 2) * .25} ${p2.x} ${p2.y}` : `M${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
      const p = s('path', { d, class: 'dg-edge', 'marker-end': `url(#arr-${sc.id})` });
      svg.append(p); paths.push({ p, to: b });
    }
  }
  const el = h('section', {}, sceneHead(sc, ctx), wrap, ...(sc.paragraphs || []).map(p => rich(p, 'p', 'dg-foot')), pageTag(sc));
  const rv = revealer(el);
  let cur = 0;
  const syncEdges = (st: number, inst?: boolean) => {
    for (const { p, to } of paths) {
      const vis = +els[to].dataset.step! <= st;
      const was = p.classList.contains('on');
      p.classList.toggle('on', vis);
      if (vis && !was && !inst) drawPath(p, .7, .15); else if (vis) { p.style.strokeDasharray = 'none'; }
      p.style.opacity = vis ? '1' : '0';
    }
  };
  const ro = new ResizeObserver(() => { layout(); syncEdges(cur, true); });
  return {
    el, steps: k - 1,
    show(st, inst) { cur = st; rv(st, inst); if (!paths.length) layout(); syncEdges(st, inst); },
    enter() { ro.observe(wrap); requestAnimationFrame(() => { layout(); syncEdges(cur, true); }); },
    leave() { ro.disconnect(); },
  };
}
