import gsap from 'gsap';
import type { Media, Question, Scene } from '../core/types';
import { h, icon } from '../core/dom';
import { toAr } from '../content/curriculum';
import type { Ctx } from '../engine/live';

/** نظام الظهور التدريجي: كل عنصر يحمل data-step يظهر عند بلوغ المرحلة */
export function revealer(root: HTMLElement, opts: { from?: gsap.TweenVars } = {}) {
  let shown = -1;
  return (step: number, instant = false) => {
    const els = Array.from(root.querySelectorAll<HTMLElement>('[data-step]'));
    for (const el of els) {
      const s = +el.dataset.step!;
      const vis = s <= step;
      const was = el.classList.contains('on');
      if (vis && !was) {
        el.classList.add('on');
        if (instant) gsap.set(el, { opacity: 1, y: 0, x: 0, scale: 1 });
        else gsap.fromTo(el, { opacity: 0, y: 26, ...(opts.from || {}), ...(el.dataset.from ? JSON.parse(el.dataset.from) : {}) }, { opacity: 1, y: 0, x: 0, scale: 1, duration: 0.7, ease: 'power3.out' });
      } else if (!vis && (was || shown === -1)) {
        el.classList.remove('on');
        gsap.killTweensOf(el);
        if (instant || shown === -1) gsap.set(el, { opacity: 0 });
        else gsap.to(el, { opacity: 0, y: 12, duration: 0.3 });
      }
    }
    // آخر عنصر ظاهر يُبرز بلطف
    root.querySelectorAll('.is-latest').forEach(e => e.classList.remove('is-latest'));
    const latest = els.filter(e => +e.dataset.step! === step && step > 0);
    latest.forEach(e => e.classList.add('is-latest'));
    shown = step;
  };
}

export function sceneHead(sc: Scene, ctx: Ctx, extra?: string) {
  return h('header', { class: 'sc-head' },
    h('div', { class: 'sc-kicker' }, h('span', { class: 'sc-dot', style: { background: ctx.unitColor } }), extra || ctx.lesson.title),
    h('h2', { class: 'sc-title', text: sc.title }),
    sc.lead ? rich(sc.lead, 'p', 'sc-lead') : null,
  );
}

export function pageTag(sc: Scene) {
  if (sc.page == null) return null;
  const p = Array.isArray(sc.page) ? sc.page : [sc.page];
  const txt = p.length > 1 ? `الكتاب ص ${toAr(p[0])}–${toAr(p[p.length - 1])}` : `الكتاب ص ${toAr(p[0])}`;
  return h('div', { class: 'page-tag', title: 'رقم الصفحة المطبوعة في الكتاب المدرسي' }, txt);
}

/** صورة تفتح «عدسة المؤرخ» عند الضغط */
export function img(m: Media, ctx: Ctx, cls = '') {
  const fig = h('figure', { class: 'fig ' + cls + (m.kind ? ' fig--' + m.kind : '') });
  const im = h('img', { src: m.src, alt: m.alt, loading: 'lazy', decoding: 'async', draggable: 'false' });
  if (m.focus) im.style.objectPosition = `${m.focus[0] * 100}% ${m.focus[1] * 100}%`;
  im.addEventListener('error', () => { fig.classList.add('fig--missing'); fig.dataset.missing = m.src; });
  fig.append(im);
  const badge = m.kind === 'illustration' ? 'رسم توضيحي من الكتاب' : m.kind === 'document' ? 'وثيقة' : m.kind === 'map' ? 'خريطة من الكتاب' : m.kind === 'photo' ? 'صورة' : m.kind === 'infographic' ? 'إنفوجرافيك الكتاب' : '';
  if (badge) fig.append(h('span', { class: 'fig-badge', text: badge }));
  if (m.caption) fig.append(h('figcaption', { text: m.caption }));
  fig.addEventListener('click', (e) => { e.stopPropagation(); ctx.openLens(m.src, m.alt, m.caption); });
  fig.setAttribute('role', 'button');
  fig.setAttribute('tabindex', '0');
  fig.setAttribute('aria-label', 'تكبير: ' + m.alt);
  return fig;
}

/** حركة كاميرا بطيئة على الصورة (Ken Burns) — تتوقف مع الإيقاف العام */
export function kenBurns(el: HTMLElement, from = 1.0, to = 1.12, dur = 22) {
  const t = gsap.fromTo(el, { scale: from }, { scale: to, duration: dur, ease: 'none', yoyo: true, repeat: -1 });
  return t;
}

/** زر إظهار الإجابة: مخفية افتراضيًا، مع تمييز نوعها */
export function answerBlock(q: Question) {
  if (!q.a) return null;
  const wrap = h('div', { class: 'ans' });
  const kind = q.answerKind === 'book' ? 'إجابة من نص الكتاب' : q.answerKind === 'open' ? 'نشاط مفتوح (لا توجد إجابة نموذجية في الكتاب)' : 'إجابة استنتاجية مقترحة (لم يرد نموذج إجابة في الكتاب)';
  const body = h('div', { class: 'ans-body ans--' + (q.answerKind || 'inferred') },
    h('div', { class: 'ans-kind', text: kind }),
    ...(Array.isArray(q.a) ? [h('ul', {}, ...q.a.map(x => h('li', { text: x })))] : [h('p', { text: q.a })]),
  );
  body.hidden = true;
  const btn = h('button', { class: 'btn-ans', type: 'button', html: icon('eye', 20) + '<span>أظهر الإجابة</span>' });
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    body.hidden = !body.hidden;
    btn.querySelector('span')!.textContent = body.hidden ? 'أظهر الإجابة' : 'أخفِ الإجابة';
    if (!body.hidden) gsap.fromTo(body, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .45 });
  });
  wrap.append(btn, body);
  return wrap;
}

export function showAllAnswers(root: HTMLElement, show = true) {
  root.querySelectorAll<HTMLElement>('.ans').forEach(a => {
    const body = a.querySelector<HTMLElement>('.ans-body')!; const btn = a.querySelector('.btn-ans span');
    body.hidden = !show; if (btn) btn.textContent = show ? 'أخفِ الإجابة' : 'أظهر الإجابة';
  });
}

/** يرسم مسار SVG تدريجيًا */
export function drawPath(p: SVGPathElement | SVGPolylineElement | SVGLineElement, dur = 1.2, delay = 0) {
  const len = (p as any).getTotalLength ? (p as any).getTotalLength() : 1000;
  p.style.strokeDasharray = `${len}`;
  return gsap.fromTo(p, { strokeDashoffset: len }, { strokeDashoffset: 0, duration: dur, delay, ease: 'power2.inOut' });
}

export const svgNS = 'http://www.w3.org/2000/svg';
export function s<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, any> = {}): SVGElementTagNameMap[K] {
  const el = document.createElementNS(svgNS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, String(v));
  return el;
}

/** تحويل نص يحوي **كلمات مميزة** إلى عناصر */
export function rich(text: string, tag: 'p' | 'span' | 'div' | 'figcaption' = 'p', cls = '') {
  const el = h(tag, { class: cls });
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  for (const p of parts) {
    if (p.startsWith('**')) el.append(h('strong', { class: 'hl', text: p.slice(2, -2) }));
    else if (p) el.append(document.createTextNode(p));
  }
  return el;
}
