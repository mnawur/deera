// تحدي الفصل — أنشطة تفاعلية مبنية على أسئلة الكتاب
import gsap from 'gsap';
import type { Question } from '../core/types';
import { h, icon } from '../core/dom';
import { answerBlock } from './util';

const shuffle = <T,>(a: T[]) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

function feedback(el: HTMLElement, ok: boolean) {
  el.classList.remove('ok', 'no'); void el.offsetWidth; el.classList.add(ok ? 'ok' : 'no');
  if (!ok) gsap.fromTo(el, { x: -8 }, { x: 0, duration: .4, ease: 'elastic.out(1,0.3)' });
}

export function questionView(q: Question, idx?: number): HTMLElement {
  const box = h('div', { class: 'qv qv--' + (q.type || 'open') });
  const head = h('div', { class: 'qv-q' });
  if (q.label) head.append(h('span', { class: 'qv-label', text: q.label }));
  head.append(h('span', { class: 'qv-text', text: q.q }));
  box.append(head);
  if (q.media && !(q.type === 'map' && q.places)) {
    const im = h('img', { src: q.media.src, alt: q.media.alt, class: 'qv-img', loading: 'lazy' });
    box.append(im);
  }
  const t = q.type || 'open';
  if (t === 'mcq' && q.options) {
    const opts = h('div', { class: 'qv-opts' });
    q.options.forEach((o, i) => {
      const b = h('button', { class: 'opt', type: 'button', text: o });
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const correct = Array.isArray(q.correct) ? (q.correct as number[]).includes(i) : q.correct === i;
        feedback(b, correct);
      });
      opts.append(b);
    });
    box.append(opts);
  } else if (t === 'tf') {
    const opts = h('div', { class: 'qv-opts qv-opts--tf' });
    for (const [lbl, val] of [['صح', true], ['خطأ', false]] as const) {
      const b = h('button', { class: 'opt', type: 'button', text: lbl });
      b.addEventListener('click', (e) => { e.stopPropagation(); feedback(b, q.correct === val); });
      opts.append(b);
    }
    box.append(opts);
  } else if (t === 'match' && q.pairs) {
    box.append(matchView(q.pairs));
  } else if (t === 'order' && q.items) {
    box.append(orderView(q.items));
  } else if (t === 'classify' && q.groups) {
    box.append(classifyView(q.groups));
  } else if (t === 'map' && q.places && q.media) {
    box.append(mapPlaceView(q));
  } else if (q.lines) {
    box.append(h('div', { class: 'qv-lines' }, ...q.lines.map(l => h('div', { class: 'qv-line' }, h('span', { text: l }), h('i')))));
  }
  const ans = answerBlock(q);
  if (ans) box.append(ans);
  return box;
}

/** مطابقة: اضغط عنصرًا من العمود الأول ثم مقابله */
function matchView(pairs: [string, string][]) {
  const wrap = h('div', { class: 'match' });
  const left = h('div', { class: 'match-col' });
  const right = h('div', { class: 'match-col' });
  let pick: HTMLElement | null = null;
  pairs.forEach(([a], i) => {
    const b = h('button', { class: 'opt', type: 'button', text: a, dataset: { k: String(i) } });
    b.addEventListener('click', (e) => { e.stopPropagation(); if (b.classList.contains('done')) return; left.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); pick = b; });
    left.append(b);
  });
  shuffle(pairs.map(([, b], i) => [b, i] as [string, number])).forEach(([txt, i]) => {
    const b = h('button', { class: 'opt', type: 'button', text: txt, dataset: { k: String(i) } });
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!pick || b.classList.contains('done')) return;
      const ok = pick.dataset.k === b.dataset.k;
      feedback(b, ok);
      if (ok) { pick.classList.add('done'); b.classList.add('done'); pick.classList.remove('sel'); pick = null; }
    });
    right.append(b);
  });
  wrap.append(left, h('div', { class: 'match-mid', html: icon('next', 28) }), right);
  return wrap;
}

/** ترتيب: اضغط العناصر بالترتيب الصحيح */
function orderView(items: string[]) {
  const wrap = h('div', { class: 'order' });
  const pool = h('div', { class: 'order-pool' });
  const slots = h('ol', { class: 'order-slots' });
  let n = 0;
  shuffle(items.map((t, i) => [t, i] as [string, number])).forEach(([t, i]) => {
    const b = h('button', { class: 'opt', type: 'button', text: t });
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (i === n) { b.classList.add('done'); b.disabled = true; slots.append(h('li', { text: t })); n++; if (n === items.length) wrap.classList.add('complete'); }
      else feedback(b, false);
    });
    pool.append(b);
  });
  const reset = h('button', { class: 'btn-mini', type: 'button', text: 'إعادة' });
  reset.addEventListener('click', (e) => { e.stopPropagation(); n = 0; slots.innerHTML = ''; wrap.classList.remove('complete'); pool.querySelectorAll('button').forEach(b => { b.classList.remove('done'); (b as HTMLButtonElement).disabled = false; }); });
  wrap.append(pool, slots, reset);
  return wrap;
}

/** تصنيف: اختر بطاقة ثم اضغط المجموعة */
function classifyView(groups: { name: string; items: string[] }[]) {
  const wrap = h('div', { class: 'classify' });
  const pool = h('div', { class: 'classify-pool' });
  const bins = h('div', { class: 'classify-bins' });
  let pick: HTMLElement | null = null;
  const all = shuffle(groups.flatMap((g, gi) => g.items.map(t => [t, gi] as [string, number])));
  for (const [t, gi] of all) {
    const b = h('button', { class: 'opt chip', type: 'button', text: t, dataset: { g: String(gi) } });
    b.addEventListener('click', (e) => { e.stopPropagation(); pool.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); pick = b; });
    pool.append(b);
  }
  groups.forEach((g, gi) => {
    const bin = h('div', { class: 'bin' }, h('div', { class: 'bin-name', text: g.name }), h('div', { class: 'bin-body' }));
    bin.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!pick) return;
      if (pick.dataset.g === String(gi)) { pick.classList.remove('sel'); pick.classList.add('done'); bin.querySelector('.bin-body')!.append(pick); pick = null; }
      else feedback(pick, false);
    });
    bins.append(bin);
  });
  wrap.append(pool, bins);
  return wrap;
}

/** حدد على الخريطة: اختر الرمز ثم المس موضعه على الخريطة الصماء */
function mapPlaceView(q: Question) {
  const places = q.places!; const tol = q.tolerance ?? 9;
  const wrap = h('div', { class: 'mp' });
  const board = h('div', { class: 'mp-board' });
  const im = h('img', { src: q.media!.src, alt: q.media!.alt, draggable: 'false' });
  board.append(im);
  const tools = h('div', { class: 'mp-tools' });
  let cur = 0;
  const placed: (HTMLElement | null)[] = places.map(() => null);
  const keys = places.map((p, i) => {
    const b = h('button', { class: 'opt mp-key', type: 'button' }, h('b', { text: p.symbol }), h('span', { text: p.label }));
    b.addEventListener('click', (e) => { e.stopPropagation(); cur = i; keys.forEach((k, j) => k.classList.toggle('sel', j === i)); });
    tools.append(b); return b;
  });
  keys[0].classList.add('sel');
  board.addEventListener('click', (e) => {
    e.stopPropagation();
    const r = board.getBoundingClientRect();
    const x = ((e as MouseEvent).clientX - r.left) / r.width * 100, y = ((e as MouseEvent).clientY - r.top) / r.height * 100;
    placed[cur]?.remove();
    const m = h('div', { class: 'mp-pin', text: places[cur].symbol, style: { left: x + '%', top: y + '%' } });
    m.dataset.x = String(x); m.dataset.y = String(y);
    board.append(m); placed[cur] = m;
    gsap.fromTo(m, { scale: .3 }, { scale: 1, duration: .35, ease: 'back.out(2)' });
    keys[cur].classList.remove('ok', 'no'); keys[cur].classList.add('put');
    const nx = placed.findIndex(p => !p); if (nx >= 0) keys[nx].click();
  });
  const check = h('button', { class: 'mp-btn', type: 'button', html: icon('check', 18) + ' تحقق' });
  check.addEventListener('click', (e) => {
    e.stopPropagation();
    places.forEach((p, i) => {
      const m = placed[i]; if (!m) return;
      const d = Math.hypot(+m.dataset.x! - p.x, +m.dataset.y! - p.y);
      const ok = d <= tol; m.classList.toggle('ok', ok); m.classList.toggle('no', !ok); feedback(keys[i], ok);
    });
  });
  const show = h('button', { class: 'mp-btn', type: 'button', text: 'أظهر المواضع' });
  let sol: HTMLElement[] = [];
  show.addEventListener('click', (e) => {
    e.stopPropagation();
    if (sol.length) { sol.forEach(x => x.remove()); sol = []; return; }
    sol = places.map(p => { const m = h('div', { class: 'mp-sol', style: { left: p.x + '%', top: p.y + '%' } }, h('b', { text: p.symbol }), h('span', { text: p.label })); board.append(m); gsap.fromTo(m, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: .4 }); return m; });
  });
  const reset = h('button', { class: 'mp-btn', type: 'button', html: icon('replay', 18) + ' من جديد' });
  reset.addEventListener('click', (e) => { e.stopPropagation(); placed.forEach((m, i) => { m?.remove(); placed[i] = null; keys[i].classList.remove('put', 'ok', 'no'); }); sol.forEach(x => x.remove()); sol = []; keys[0].click(); });
  tools.append(h('div', { class: 'mp-acts' }, check, show, reset),
    h('p', { class: 'mp-note', text: 'المواضع الصحيحة مأخوذة من خريطة الكتاب ومطابقتها على الخريطة الصماء تقريبية، لذلك يُقبل التحديد القريب.' }));
  wrap.append(board, tools);
  return wrap;
}
