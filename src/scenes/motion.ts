// مشهد موشن جرافيك برمجي (بديل الفيديو): لقطات متتابعة بحركة كاميرا ونصوص
// تشغيله اختياري: المعلم يتنقل بين اللقطات يدويًا، أو يضغط «تشغيل المقطع» ليعرض تلقائيًا، مع إيقاف وإعادة وسرعة.
import gsap from 'gsap';
import type { Scene } from '../core/types';
import { h, icon } from '../core/dom';
import type { Ctx, SceneView } from '../engine/live';
import { sceneHead, pageTag, rich } from './util';
import { toAr } from '../content/curriculum';

export function motionScene(sc: Scene, ctx: Ctx): SceneView {
  const frames = sc.frames || [];
  const screen = h('div', { class: 'mo-screen' });
  const frameEls = frames.map((f, i) => {
    const fe = h('div', { class: 'mo-frame' + (f.media ? ' has-img' : '') });
    if (f.media) { const im = h('img', { src: f.media.src, alt: f.media.alt, class: 'mo-img' }); fe.append(h('div', { class: 'mo-imgwrap' }, im)); }
    if (!f.media) fe.append(h('div', { class: 'mo-ghost', text: toAr(i + 1) }), h('div', { class: 'mo-glow' }));
    fe.append(h('div', { class: 'mo-cap' }, rich(f.text, 'div', 'mo-text'), f.media ? null : h('div', { class: 'mo-rule' }), f.sub ? rich(f.sub, 'div', 'mo-sub') : null));
    screen.append(fe);
    return fe;
  });
  const bar = h('div', { class: 'mo-bar' });
  const ticks = frames.map((_, i) => { const t = h('button', { class: 'mo-tick', type: 'button', 'aria-label': 'لقطة ' + (i + 1) }); t.addEventListener('click', (e) => { e.stopPropagation(); ctx.engine.goto(ctx.engine.index, i); }); bar.append(t); return t; });
  const playBtn = h('button', { class: 'mo-play', type: 'button', html: icon('play', 22) + '<span>تشغيل المقطع</span>' });
  const replay = h('button', { class: 'mo-btn', type: 'button', html: icon('replay', 20), 'aria-label': 'إعادة المقطع' });
  const controls = h('div', { class: 'mo-controls' }, playBtn, replay, bar);
  const el = h('section', {}, sceneHead(sc, ctx, 'مشهد موشن جرافيك'), h('div', { class: 'mo-wrap' }, screen, controls), pageTag(sc));
  let cur = -1;
  let auto: gsap.core.Tween | null = null;
  let kb: gsap.core.Tween | null = null;
  let playing = false;

  function render(i: number, inst = false) {
    if (i === cur) return;
    const prev = frameEls[cur];
    const f = frames[i];
    const fe = frameEls[i];
    if (prev) gsap.to(prev, { opacity: 0, duration: inst ? 0 : .6, onComplete: () => prev.classList.remove('on') });
    fe.classList.add('on');
    gsap.fromTo(fe, { opacity: 0 }, { opacity: 1, duration: inst ? 0 : .8 });
    const im = fe.querySelector<HTMLElement>('.mo-img');
    kb?.kill();
    if (im) {
      const [x, y, z] = f.zoom || [50, 50, 1.15];
      kb = gsap.fromTo(im, { scale: 1, transformOrigin: `${x}% ${y}%` }, { scale: z, duration: (f.dur || 5) + 1, ease: 'sine.inOut' });
    }
    const txt = fe.querySelector('.mo-text'); const sub = fe.querySelector('.mo-sub');
    const ghost = fe.querySelector('.mo-ghost'), rule = fe.querySelector('.mo-rule'), glow = fe.querySelector('.mo-glow');
    if (!inst && ghost) gsap.fromTo(ghost, { opacity: 0, scale: .7, x: 60 }, { opacity: .09, scale: 1, x: 0, duration: 1.4, ease: 'power3.out' });
    if (!inst && rule) gsap.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 1, delay: .5, ease: 'power2.out' });
    if (glow) gsap.fromTo(glow, { xPercent: -30, opacity: .0 }, { xPercent: 30, opacity: .5, duration: (f.dur || 5) + 1, ease: 'sine.inOut' });
    if (!inst) {
      gsap.fromTo(txt, { opacity: 0, y: 30, letterSpacing: '2px' }, { opacity: 1, y: 0, letterSpacing: '0px', duration: .9, delay: .2, ease: 'power3.out' });
      if (sub) gsap.fromTo(sub, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .8, delay: .7 });
    }
    ticks.forEach((t, k) => t.classList.toggle('on', k <= i));
    cur = i;
  }
  function setPlaying(on: boolean) {
    playing = on;
    auto?.kill(); auto = null;
    playBtn.innerHTML = on ? icon('pause', 22) + '<span>إيقاف المقطع</span>' : icon('play', 22) + '<span>تشغيل المقطع</span>';
    if (on) schedule();
  }
  function schedule() {
    const f = frames[cur];
    auto = gsap.delayedCall(f?.dur || 5, () => {
      if (!playing) return;
      if (ctx.engine.step < frames.length - 1) { ctx.engine.next(); schedule(); }
      else setPlaying(false);
    });
  }
  playBtn.addEventListener('click', (e) => { e.stopPropagation(); if (!playing && ctx.engine.step >= frames.length - 1) ctx.engine.goto(ctx.engine.index, 0); setPlaying(!playing); });
  replay.addEventListener('click', (e) => { e.stopPropagation(); ctx.engine.goto(ctx.engine.index, 0); setPlaying(true); });
  return {
    el, steps: frames.length - 1,
    show(st, inst) { render(st, inst); },
    leave() { setPlaying(false); kb?.kill(); },
    action(name) { if (name === 'play') { setPlaying(true); return true; } if (name === 'stop') { setPlaying(false); return true; } return false; },
    playing: () => playing,
  };
}
