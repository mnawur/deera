// القصص والمواقف التعليمية (الوحدة القانونية): حوار يتكشف سطرًا سطرًا بتحكم المعلم،
// مع وقفات «توقف واسأل» للمتعلمين قبل كشف ما يليها، وخلاصة الموقف بنص الكتاب.
// الشخصيات تُمثَّل بأسمائها وأدوارها فقط، دون رسم وجوه أو ملامح.
import gsap from 'gsap';
import type { Scene, StoryBeat } from '../core/types';
import { h, icon } from '../core/dom';
import type { Ctx, SceneView } from '../engine/live';
import { sceneHead, pageTag, rich, img } from './util';

const PLACE_ICON: [RegExp, string][] = [
  [/موقف/, '<rect x="14" y="10" width="36" height="46" rx="4"/><path d="M24 10v-2h16v2M22 24h20M22 32h20M22 40h12"/><circle cx="44" cy="46" r="7"/><path d="M49 51l5 5"/>'],
  [/سوق/, '<path d="M8 40h48M12 40V22l20-10 20 10v18"/><path d="M18 40V28h10v12M36 40V28h10v12"/><path d="M12 22h40"/>'],
  [/قاض|محكم|مجلس/, '<path d="M10 52h44M14 46h36M16 46V24M26 46V24M38 46V24M48 46V24M10 24h44L32 10z"/>'],
  [/شجر/, '<path d="M32 54V32"/><circle cx="32" cy="22" r="14"/><path d="M24 54h16"/>'],
  [/بيت المال|بيت/, '<path d="M10 30L32 12l22 18M16 26v26h32V26"/><rect x="27" y="38" width="10" height="14"/>'],
  [/سفر|عاد/, '<path d="M8 44h48"/><path d="M14 44c6-14 30-14 36 0"/><circle cx="20" cy="48" r="4"/><circle cx="44" cy="48" r="4"/>'],
];
function placeSvg(place: string) {
  const d = PLACE_ICON.find(([r]) => r.test(place))?.[1] || '<circle cx="32" cy="32" r="18"/>';
  return `<svg viewBox="0 0 64 64" width="120" height="120" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}

export function storyScene(sc: Scene, ctx: Ctx): SceneView {
  const cast = sc.cast || [];
  const beats: StoryBeat[] = sc.beats || [];
  const who = (id?: string) => cast.find(c => c.id === id);

  // لوحة المكان والشخصيات
  const placeIco = h('div', { class: 'st-place-ico' });
  const placeName = h('div', { class: 'st-place-name' });
  const castList = h('ul', { class: 'st-cast' }, ...cast.map(c => h('li', { class: 'st-actor', dataset: { id: c.id }, style: { '--c': c.color || 'var(--gold)' } as any }, h('i', { text: c.name.replace(/^ال/, '').charAt(0) }), h('span', { text: c.name }))));
  const figBox = h('div', { class: 'st-figbox' });
  let curFig = '';
  function setFig(m: any, instant: boolean) {
    const src = m?.src || '';
    if (src === curFig) return; curFig = src;
    figBox.innerHTML = '';
    if (m) { const f = img(m, ctx, 'st-fig'); figBox.append(f); if (!instant) gsap.fromTo(f, { opacity: 0, scale: .96 }, { opacity: 1, scale: 1, duration: .6 }); }
  }
  const side = h('aside', { class: 'st-side' }, h('div', { class: 'st-place' }, placeIco, placeName), figBox, castList,
    cast.length ? h('div', { class: 'st-hint', text: 'الشخصيات ممثلة بأدوارها دون رسم ملامح' }) : null);

  // الحوار
  const chat = h('div', { class: 'st-chat', role: 'log', 'aria-live': 'polite' });
  const rows = beats.map((b, i) => {
    let row: HTMLElement;
    if (b.ask) {
      row = h('div', { class: 'st-ask' }, h('span', { class: 'st-ask-k', html: icon('pause', 20) + ' توقف واسأل المتعلمين' }), rich(b.ask, 'p'));
    } else if (b.answer) {
      row = h('div', { class: 'st-moral st-answer' }, h('span', { class: 'st-moral-k', html: icon('check', 20) + ' الإجابة من الكتاب' }), rich(b.answer, 'p'));
    } else if (b.moral) {
      row = h('div', { class: 'st-moral' }, h('span', { class: 'st-moral-k', html: icon('book', 20) + ' خلاصة الموقف من الكتاب' }), rich(b.moral, 'p'));
    } else if (!b.who || b.who === 'narrator') {
      row = h('div', { class: 'st-narr' }, rich(b.text || '', 'p'));
    } else {
      const c = who(b.who);
      row = h('div', { class: 'st-line st-line--' + (c?.side || 'a'), style: { '--c': c?.color || 'var(--gold)' } as any },
        h('b', { class: 'st-who', text: c?.name || b.who }), rich(b.text || '', 'p', 'st-say'));
    }
    row.dataset.i = String(i);
    row.style.display = 'none';
    chat.append(row);
    return row;
  });

  const el = h('section', { class: 'st' }, sceneHead(sc, ctx), h('div', { class: 'st-wrap' }, chat, side), pageTag(sc));
  let curPlace = '';

  function setPlace(p: string, instant: boolean) {
    if (!p || p === curPlace) return;
    curPlace = p;
    placeIco.innerHTML = placeSvg(p); placeName.textContent = p;
    if (!instant) gsap.fromTo([placeIco, placeName], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .6, stagger: .08 });
  }
  function speaker(id?: string) {
    castList.querySelectorAll<HTMLElement>('.st-actor').forEach(a => a.classList.toggle('on', a.dataset.id === id));
  }
  function render(st: number, instant: boolean) {
    let place = beats.find(b => b.place)?.place || '';
    let lastWho: string | undefined;
    let fig: any = sc.media || beats.find(b => b.media)?.media || null;
    rows.forEach((r, i) => {
      const vis = i < st;
      if (vis && beats[i].place) place = beats[i].place!;
      if (vis && beats[i].media) fig = beats[i].media;
      if (vis) lastWho = beats[i].who && beats[i].who !== 'narrator' ? beats[i].who : beats[i].focus;
      const was = r.style.display !== 'none';
      r.style.display = vis ? '' : 'none';
      if (vis && !was && !instant) gsap.fromTo(r, { opacity: 0, y: 24, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .55, ease: 'power3.out' });
      r.classList.toggle('is-latest', i === st - 1);
    });
    setPlace(place, instant);
    setFig(fig, instant);
    speaker(lastWho);
    const last = rows[st - 1];
    if (last) requestAnimationFrame(() => chat.scrollTo({ top: chat.scrollHeight, behavior: instant ? 'auto' : 'smooth' }));
  }

  return {
    el, steps: beats.length,
    show(st, inst) { render(st, !!inst); },
    action(name) {
      if (name === 'answer') { render(beats.length, false); return true; }
      if (name === 'replay') { render(0, true); return true; }
      return false;
    },
    stepLabels: beats.map(b => b.ask ? 'سؤال' : b.answer ? 'الإجابة' : b.moral ? 'الخلاصة' : (who(b.who)?.name || 'الراوي')),
  };
}
