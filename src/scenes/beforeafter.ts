// «قبل وبعد»: مقارنة صورتين متطابقتين في الإطار بشريط سحب (اللمس، الفأرة، لوحة المفاتيح)
import gsap from 'gsap';
import type { Scene } from '../core/types';
import { h } from '../core/dom';
import type { Ctx, SceneView } from '../engine/live';
import { sceneHead, pageTag, rich } from './util';

export function beforeAfterScene(sc: Scene, ctx: Ctx): SceneView {
  const A = sc.media!, B = sc.extra.after;
  const before = h('img', { src: A.src, alt: A.alt, class: 'ba-img', draggable: 'false' });
  const after = h('img', { src: B.src, alt: B.alt, class: 'ba-img ba-after', draggable: 'false' });
  const handle = h('div', { class: 'ba-handle', role: 'slider', tabindex: '0', 'aria-label': 'اسحب للمقارنة', 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('span', { text: '⟷' }));
  const box = h('div', { class: 'ba-box' }, before, after, handle,
    h('b', { class: 'ba-tag ba-tag--a', text: sc.extra.beforeLabel || 'قبل' }), h('b', { class: 'ba-tag ba-tag--b', text: sc.extra.afterLabel || 'بعد' }));
  const st = { p: 0 };
  const apply = () => { after.style.clipPath = `inset(0 ${100 - st.p}% 0 0)`; handle.style.left = st.p + '%'; handle.setAttribute('aria-valuenow', String(Math.round(st.p))); };
  const to = (p: number, dur = .9) => { gsap.killTweensOf(st); p = Math.max(0, Math.min(100, p)); dur ? gsap.to(st, { p, duration: dur, ease: 'power2.inOut', onUpdate: apply }) : (st.p = p, apply()); };
  let drag = false;
  const at = (e: PointerEvent) => { const r = box.getBoundingClientRect(); to((e.clientX - r.left) / r.width * 100, 0); };
  box.addEventListener('pointerdown', e => { drag = true; try { box.setPointerCapture(e.pointerId); } catch { } at(e); e.stopPropagation(); });
  box.addEventListener('pointermove', e => { if (drag) at(e); });
  box.addEventListener('pointerup', e => { drag = false; e.stopPropagation(); });
  handle.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { to(st.p - 5, .2); e.stopPropagation(); e.preventDefault(); } if (e.key === 'ArrowRight') { to(st.p + 5, .2); e.stopPropagation(); e.preventDefault(); } });
  const side = h('aside', { class: 'ba-side' }, ...(sc.paragraphs || []).map((p, i) => { const el = rich(p, 'p', 'ba-p'); el.dataset.i = String(i); return el; }));
  const el = h('section', {}, sceneHead(sc, ctx), h('div', { class: 'ba-wrap' }, box, side),
    h('div', { class: 'map-cap', text: `يمين: ${A.caption || A.alt} — يسار: ${B.caption || B.alt}` }), pageTag(sc));
  apply();
  // المراحل: ٠ الصورة الأولى كاملة، ١ نصف الثانية، ٢ الثانية كاملة
  return {
    el, steps: 2,
    show(s, inst) { to(s === 0 ? 0 : s === 1 ? 50 : 100, inst ? 0 : 1.2); side.querySelectorAll<HTMLElement>('.ba-p').forEach(p => p.classList.toggle('on', +p.dataset.i! <= s)); },
    action(name) { if (name === 'answer') { to(100); return true; } if (name === 'replay') { to(0, .6); return true; } return false; },
  };
}
