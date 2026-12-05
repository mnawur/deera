// DEERA STUDIO | مركز قيادة المعلم
import gsap from 'gsap';
import type { Lesson, Unit } from '../core/types';
import { h, icon, store, $ } from '../core/dom';
import { UNITS, READY, BOOK, ORDINAL, ORDINAL_M, toAr } from '../content/curriculum';
import { DeeraLive } from '../engine/live';
import { Board } from './board';
import { Link, type Msg } from './link';
import { Voice, type MicState, type VoiceMode } from '../voice/voice';
import { COMMANDS } from '../voice/arabic';

const app = () => $('#app');

interface Resume { id: string; scene: number; step: number; title: string; t: number; }

/* ======================= الشاشة الرئيسية: ٣ خطوات ======================= */
export function home(selUnit?: number) {
  const root = app();
  root.innerHTML = '';
  root.className = 'view-home';
  let unit: Unit | null = UNITS.find(u => u.no === selUnit) || null;
  let pick: { kind: 'lesson' | 'extra'; id: string; title: string; load: () => Promise<{ default: Lesson }> } | null = null;

  const resume = store.get<Resume | null>('resume', null);
  const brand = h('div', { class: 'hm-brand' },
    h('div', { class: 'hm-logo', html: logoSVG() }),
    h('div', {}, h('h1', { class: 'hm-name' }, h('span', { text: 'دِيرَة' }), h('small', { text: 'DEERA' })),
      h('p', { class: 'hm-slogan', text: 'حين يتحوّل التاريخ إلى مشهد' })),
  );
  const bookInfo = h('div', { class: 'hm-book' }, h('b', { text: BOOK.title }), h('span', { text: `${BOOK.grade} · ${BOOK.term} · ${BOOK.year}` }));
  const units = h('div', { class: 'hm-units', role: 'list' });
  const lessons = h('div', { class: 'hm-lessons' });
  const startBtn = h('button', { class: 'hm-start', type: 'button', disabled: true, html: icon('play', 26) + '<span>ابدأ الشرح</span>' });
  const steps = h('ol', { class: 'hm-steps' }, h('li', { class: 's1 on', text: 'اختر الوحدة' }), h('li', { class: 's2', text: 'اختر الدرس' }), h('li', { class: 's3', text: 'ابدأ الشرح' }));

  UNITS.forEach(u => {
    const ready = u.lessons.filter(l => READY.has(`u${u.no}l${l.no}`)).length + u.extras.filter(x => READY.has(x.id)).length;
    const total = u.lessons.length + u.extras.length;
    const b = h('button', { class: 'hm-unit', type: 'button', role: 'listitem', style: { '--uc': u.color } as any },
      h('span', { class: 'hm-unit-no', text: toAr(u.no) }),
      h('span', { class: 'hm-unit-t' }, h('small', { text: 'الوحدة التعلمية ' + ORDINAL[u.no] }), h('b', { text: u.title })),
      h('span', { class: 'hm-unit-ready', text: ready === total ? 'جاهزة' : `${toAr(ready)} من ${toAr(total)} جاهز` }));
    b.addEventListener('click', () => selectUnit(u, b));
    units.append(b);
    if (unit?.no === u.no) queueMicrotask(() => selectUnit(u, b));
  });

  function selectUnit(u: Unit, btn: HTMLElement) {
    unit = u; pick = null; startBtn.disabled = true;
    units.querySelectorAll('.on').forEach(x => x.classList.remove('on')); btn.classList.add('on');
    steps.querySelector('.s2')!.classList.add('on'); steps.querySelector('.s3')!.classList.remove('on');
    lessons.innerHTML = '';
    lessons.style.setProperty('--uc', u.color);
    lessons.append(h('div', { class: 'hm-lessons-h', text: u.title }));
    const all = [
      ...u.lessons.map(l => ({ kind: 'lesson' as const, id: `u${u.no}l${l.no}`, label: 'الدرس ' + ORDINAL_M[l.no], title: l.title, page: l.page, load: l.load })),
      ...u.extras.map(x => ({ kind: 'extra' as const, id: x.id, label: x.id.endsWith('proj') ? 'مشروع' : 'تقويم', title: x.title, page: x.page, load: x.load })),
    ];
    all.forEach((l, i) => {
      const ok = READY.has(l.id);
      const b = h('button', { class: 'hm-lesson' + (ok ? '' : ' is-pending'), type: 'button', disabled: !ok },
        h('span', { class: 'hm-l-label', text: l.label }), h('b', { text: l.title }),
        h('span', { class: 'hm-l-page', text: ok ? 'ص ' + toAr(l.page) : 'قيد الإنتاج' }));
      b.addEventListener('click', () => {
        lessons.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on');
        pick = { kind: l.kind, id: l.id, title: l.title, load: l.load };
        startBtn.disabled = false; steps.querySelector('.s3')!.classList.add('on');
        startBtn.focus({ preventScroll: true });
      });
      b.addEventListener('dblclick', () => pick && start(pick.id));
      lessons.append(b);
      gsap.fromTo(b, { opacity: 0, x: -20 }, { opacity: 1, x: 0, delay: i * .04, duration: .4 });
    });
  }
  startBtn.addEventListener('click', () => pick && start(pick.id));

  const resumeEl = resume && READY.has(resume.id) ? h('button', { class: 'hm-resume', type: 'button' },
    h('span', { html: icon('replay', 20) }), h('span', {}, h('small', { text: 'استكمال الشرح' }), h('b', { text: resume.title }))) : null;
  resumeEl?.addEventListener('click', () => start(resume!.id, resume!.scene, resume!.step));

  root.append(
    h('main', { class: 'hm' },
      h('section', { class: 'hm-side' }, brand, bookInfo, steps, resumeEl,
        h('div', { class: 'hm-foot' },
          h('div', { class: 'hm-sign' }, h('small', { text: 'التصميم التعليمي' }), h('b', { text: BOOK.designer })),
          h('div', { class: 'hm-links' },
            linkBtn('remote', 'هاتف المعلم (تحكم عن بعد)', () => { location.hash = 'remote'; }),
            linkBtn('book', 'دليل المعلم', () => guide())))),
      h('section', { class: 'hm-main' },
        whyDeera(),
        h('h2', { class: 'hm-h', text: 'اختر الوحدة التعلمية' }), units,
        lessons,
        h('div', { class: 'hm-cta' }, startBtn)),
    ));
  gsap.from('.hm-unit', { opacity: 0, y: 20, stagger: .06, duration: .5 });
}

/** قسم «لماذا دِيرَة؟»: عنوان يُكتب حرفًا حرفًا، خط ذهبي يُرسم، ثم النص كلمةً كلمة */
function whyDeera() {
  const TEXT = '«لأن الاسم يعكس الهوية الكويتية ومضمون المنهج، ويعبّر عن فكرة الموقع في استكشاف تاريخ الوطن وجغرافيته بأسلوب بصري تفاعلي مبتكر.»';
  const title = h('h2', { class: 'why-t', 'aria-label': 'لماذا دِيرَة؟' });
  // الكلمات تبقى متصلة الحروف (العربية)، فالحركة على مستوى الكلمة
  ['لماذا', 'دِيرَة؟'].forEach((w, i) => title.append(h('span', { class: 'why-tw' + (i === 1 ? ' why-name' : ''), text: w, 'aria-hidden': 'true' }), ' '));
  const line = h('span', { class: 'why-line', 'aria-hidden': 'true' });
  const p = h('p', { class: 'why-p', 'aria-label': TEXT });
  TEXT.split(' ').forEach(w => p.append(h('span', { class: 'why-w', text: w, 'aria-hidden': 'true' }), ' '));
  const glow = h('span', { class: 'why-glow', 'aria-hidden': 'true' });
  const box = h('section', { class: 'why', 'aria-label': 'لماذا دِيرَة؟' }, glow, h('span', { class: 'why-mark', 'aria-hidden': 'true', text: 'د' }), title, line, p);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) requestAnimationFrame(() => {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.fromTo(box, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .6 })
      .fromTo(box.querySelector('.why-mark'), { opacity: 0, scale: .6, rotate: -8 }, { opacity: .08, scale: 1, rotate: 0, duration: 1.4 }, 0)
      .fromTo(title.querySelectorAll('.why-tw'), { opacity: 0, y: 34, filter: 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .8, stagger: .22 }, .15)
      .fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: .9, ease: 'power2.inOut' }, '-=.3')
      .fromTo(p.querySelectorAll('.why-w'), { opacity: 0, y: 12, filter: 'blur(4px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .5, stagger: .045 }, '-=.4')
      .fromTo(glow, { xPercent: 60, opacity: 0 }, { xPercent: -60, opacity: 1, duration: 2.2, ease: 'sine.inOut' }, .3)
      .to(glow, { opacity: 0, duration: .8 });
  });
  return box;
}

function linkBtn(ic: string, label: string, fn: () => void) {
  const b = h('button', { class: 'hm-link', type: 'button', html: icon(ic, 18) + `<span>${label}</span>` });
  b.addEventListener('click', fn); return b;
}

export function findEntry(id: string) {
  for (const u of UNITS) {
    for (const l of u.lessons) if (`u${u.no}l${l.no}` === id) return { unit: u, load: l.load };
    for (const x of u.extras) if (x.id === id) return { unit: u, load: x.load };
  }
  return null;
}

/* ======================= شاشة الشرح ======================= */
let engine: DeeraLive | null = null;
let voice: Voice | null = null;
const link = new Link();
let lastState: Msg | null = null;

export async function start(id: string, scene = 0, step = 0) {
  const entry = findEntry(id);
  if (!entry) return home();
  const root = app();
  root.className = 'view-player';
  root.innerHTML = '<div class="loading"><span></span>جارٍ تحضير المشهد…</div>';
  let lesson: Lesson;
  try { lesson = (await entry.load()).default; }
  catch (e) { root.innerHTML = ''; root.append(h('div', { class: 'loading', text: 'تعذر تحميل الدرس. تحقق من الاتصال ثم أعد المحاولة.' })); return; }
  player(lesson, entry.unit, scene, step);
}

function player(lesson: Lesson, unit: Unit, scene: number, step: number) {
  const root = app();
  root.innerHTML = '';
  document.documentElement.style.setProperty('--uc', unit.color);

  const stage = h('div', { class: 'stage', role: 'region', 'aria-label': 'مشهد الدرس', 'aria-live': 'polite' });
  const frame = h('div', { class: 'stage-frame' }, stage);
  const viewport = h('div', { class: 'viewport' }, frame);
  const counter = h('div', { class: 'pl-counter' });
  const progress = h('div', { class: 'pl-progress' }, h('i'));
  const top = h('header', { class: 'pl-top' },
    iconBtn('home', 'الرئيسية', () => { teardown(); home(unit.no); }),
    h('div', { class: 'pl-title' }, h('small', { text: `الوحدة ${ORDINAL[unit.no]} · ${lesson.no ? 'الدرس ' + ORDINAL_M[lesson.no] : ''}` }), h('b', { text: lesson.title })),
    counter);
  // الأدوات الأساسية الست فقط
  const bPrev = iconBtn('prev', 'السابق', () => engine!.prev(), 'big');
  const bPlay = iconBtn('pause', 'إيقاف الحركة', () => engine!.togglePause(), '');
  const bReplay = iconBtn('replay', 'إعادة المشهد', () => engine!.replay());
  const bMic = iconBtn('mic', 'التحكم الصوتي', () => toggleMic(), 'mic');
  const bFull = iconBtn('full', 'ملء الشاشة', () => toggleFull());
  const bNext = iconBtn('next', 'التالي', () => engine!.next(), 'big primary');
  const bMenu = iconBtn('menu', 'الأدوات', () => drawer.toggle());
  const micStatus = h('div', { class: 'mic-status', hidden: true });
  const controls = h('nav', { class: 'pl-controls', 'aria-label': 'أدوات التحكم' }, bMenu, h('span', { class: 'sp' }), bPrev, bPlay, bReplay, bMic, bFull, bNext);
  const toast = h('div', { class: 'toast', hidden: true });
  const blackout = h('div', { class: 'blackout', hidden: true });
  const spot = h('div', { class: 'spot', hidden: true });
  root.append(h('div', { class: 'pl' }, top, progress, viewport, controls, micStatus, toast));
  frame.append(spot, blackout);

  const board = new Board(frame, viewport);
  board.onClose = () => { if (engine?.paused && frozeForBoard) { engine.togglePause(false); } frozeForBoard = false; };
  let frozeForBoard = false;

  engine = new DeeraLive(stage, lesson, { unitColor: unit.color, openLens });
  (window as any).__deeraEngine = engine;
  const drawer = makeDrawer(lesson, unit, board);
  root.append(drawer.el);

  // ملاءمة المشهد 16:9 لأي شاشة
  const fit = () => {
    const r = viewport.getBoundingClientRect();
    const sc = Math.min(r.width / 1600, r.height / 900);
    frame.style.transform = `scale(${sc})`;
    frame.style.left = (r.width - 1600 * sc) / 2 + 'px';
    frame.style.top = (r.height - 900 * sc) / 2 + 'px';
  };
  const ro = new ResizeObserver(fit); ro.observe(viewport); fit();

  engine.on(s => {
    counter.textContent = `${toAr(s.scene + 1)} / ${toAr(s.total)}`;
    (progress.firstChild as HTMLElement).style.width = ((s.scene + (s.steps ? s.step / (s.steps + 1) : 0)) / s.total * 100) + '%';
    bPlay.innerHTML = icon(s.playing ? 'pause' : 'play', 26);
    bPlay.setAttribute('aria-label', s.playing ? 'إيقاف الحركة' : 'استئناف الحركة'); bPlay.title = bPlay.getAttribute('aria-label')!;
    bPrev.disabled = s.scene === 0 && s.step === 0;
    bNext.disabled = s.scene === s.total - 1 && s.step >= s.steps;
    store.set('resume', { id: lesson.id, scene: s.scene, step: s.step, title: `${lesson.title} — ${lesson.scenes[s.scene].title}`, t: Date.now() } as Resume);
    drawer.sync(s.scene);
    if (voice) voice.current = s.scene;
    const sc = lesson.scenes[s.scene];
    lastState = { t: 'state', lesson: lesson.id, title: lesson.title, scene: s.scene, step: s.step, steps: s.steps, total: s.total, sceneTitle: sc.title, nextTitle: lesson.scenes[s.scene + 1]?.title || '—', notes: sc.notes || '', playing: s.playing, scenes: lesson.scenes.map(x => x.title) };
    link.send(lastState);
  });
  engine.goto(scene, step);

  // الأوامر المشتركة (لوحة المفاتيح، الصوت، جهاز التحكم، نافذة المعلم)
  const run = (c: string, arg?: any): boolean => {
    const e = engine!;
    const jump = (pred: (k: string) => boolean) => { const i = e.findScene(s => pred(s.kind)); if (i >= 0) { e.goto(i, 0); return true; } return false; };
    switch (c) {
      case 'next': e.next(); return true;
      case 'prev': e.prev(); return true;
      case 'pause': e.togglePause(true); return true;
      case 'resume': e.togglePause(false); return true;
      case 'toggle': e.togglePause(); return true;
      case 'replay': if (!e.action('replay')) e.replay(); return true;
      case 'goto': e.goto(arg.scene ?? arg, arg.step ?? 0); return true;
      case 'map': return e.action('map') || jump(k => k === 'map') || (say('لا توجد خريطة في هذا الدرس'), false);
      case 'image': { const m = JSON.stringify(e.scene).match(/media\/[^"]+?\.(?:jpg|png|webp)/); if (m) { openLens(m[0], e.scene.title); return true; } return false; }
      case 'video': return e.action('play') || (jump(k => k === 'motion') && (setTimeout(() => e.action('play'), 900), true));
      case 'causes': case 'effects': e.revealAll(); return true;
      case 'answer': return e.action('answer') || (e.revealAll(), e.action('answer'));
      case 'hideAnswer': return e.action('hideAnswer');
      case 'activity': return jump(k => k === 'activities');
      case 'quiz': return jump(k => k === 'quiz');
      case 'summary': return jump(k => k === 'summary');
      case 'objectives': return jump(k => k === 'objectives');
      case 'board': frozeForBoard = false; board.show(true); return true;
      case 'freeze': e.togglePause(true); frozeForBoard = true; board.show(false); return true;
      case 'fullscreen': toggleFull(true); return true;
      case 'exitFull': toggleFull(false); return true;
      case 'focus': toggleSpot(); return true;
      case 'blackout': blackout.hidden = !blackout.hidden; return true;
      case 'stopListening': voice?.stop(); return true;
      case 'speed': e.setSpeed(arg); return true;
    }
    return false;
  };
  (window as any).__deeraRun = run;

  function say(t: string, action?: { label: string; fn: () => void }) {
    toast.innerHTML = ''; toast.append(h('span', { text: t }));
    if (action) { const b = h('button', { type: 'button', text: action.label }); b.addEventListener('click', () => { action.fn(); toast.hidden = true; }); toast.append(b); }
    toast.hidden = false;
    gsap.fromTo(toast, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .3 });
    clearTimeout((toast as any)._t); (toast as any)._t = setTimeout(() => (toast.hidden = true), action ? 7000 : 2600);
  }

  // لوحة المفاتيح وأجهزة التحكم بالعروض (PageDown/PageUp/الأسهم/النقطة)
  const onKey = (ev: KeyboardEvent) => {
    if ((ev.target as HTMLElement)?.closest('input,textarea,select')) return;
    const k = ev.key;
    if (['ArrowLeft', 'PageDown', ' ', 'Enter'].includes(k)) { if (k === 'Enter' && (ev.target as HTMLElement)?.tagName === 'BUTTON') return; ev.preventDefault(); run('next'); }
    else if (['ArrowRight', 'PageUp', 'Backspace'].includes(k)) { ev.preventDefault(); run('prev'); }
    else if (k === 'Escape') { if (board.open) board.hide(); else if (!spot.hidden) toggleSpot(false); else if (!blackout.hidden) blackout.hidden = true; else drawer.close(); }
    else if (k === '.' || k === 'b' || k === 'B') run('blackout');
    else if (k === 'p' || k === 'P' || k === 'ح') run('toggle');
    else if (k === 'r' || k === 'R' || k === 'ق') run('replay');
    else if (k === 'f' || k === 'F' || k === 'F5' || k === 'ب') { ev.preventDefault(); toggleFull(); }
    else if (k === 'w' || k === 'W' || k === 'ص') run('board');
    else if (k === 'a' || k === 'A' || k === 'ش') run('answer');
    else if (k === 'm' || k === 'M' || k === 'ة') toggleMic();
    else if (k === 'Home') engine!.goto(0);
    else if (k === 'End') engine!.goto(lesson.scenes.length - 1);
  };
  window.addEventListener('keydown', onKey);

  // السحب باللمس على المشهد
  let sx = 0, sy = 0, st = 0;
  viewport.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; st = Date.now(); });
  viewport.addEventListener('pointerup', e => {
    if (board.open || !spot.hidden) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - st < 700) { dx < 0 ? run('next') : run('prev'); }
  });

  // وضع التركيز: بقعة ضوء تتبع إصبع/مؤشر المعلم
  let spotR = 220;
  function toggleSpot(on?: boolean) {
    spot.hidden = on === undefined ? !spot.hidden : !on;
    if (!spot.hidden) { spot.style.setProperty('--x', '800px'); spot.style.setProperty('--y', '450px'); spot.style.setProperty('--r', spotR + 'px'); }
  }
  spot.addEventListener('pointermove', e => { const r = frame.getBoundingClientRect(); const k = 1600 / r.width; spot.style.setProperty('--x', (e.clientX - r.left) * k + 'px'); spot.style.setProperty('--y', (e.clientY - r.top) * k + 'px'); });
  spot.addEventListener('wheel', e => { e.preventDefault(); spotR = Math.max(90, Math.min(600, spotR - e.deltaY * .4)); spot.style.setProperty('--r', spotR + 'px'); }, { passive: false });
  spot.addEventListener('dblclick', () => toggleSpot(false));

  function toggleFull(force?: boolean) {
    const d = document as any; const el = document.documentElement as any;
    const isFull = !!(d.fullscreenElement || d.webkitFullscreenElement);
    const want = force ?? !isFull;
    try {
      if (want && !isFull) (el.requestFullscreen?.() || el.webkitRequestFullscreen?.())?.catch?.(() => root.classList.toggle('pseudo-full', true));
      else if (!want && isFull) (d.exitFullscreen?.() || d.webkitExitFullscreen?.());
      if (!el.requestFullscreen && !el.webkitRequestFullscreen) root.classList.toggle('pseudo-full', want);
    } catch { root.classList.toggle('pseudo-full', want); }
  }

  // ===== الصوت =====
  if (!voice) {
    voice = new Voice({
      onState: (s: MicState, info?: string) => micUI(s, info),
      onText: (t, final) => { micText.textContent = t; if (final) micText.classList.add('final'); else micText.classList.remove('final'); },
      onCommand: (c, heard) => { const ok = (window as any).__deeraRun?.(c); flashMic(ok ? '✓ ' + cmdLabel(c) : heard); },
      onConcept: (i, score, heard, auto) => {
        const t = engine!.lesson.scenes[i].title;
        if (auto) { engine!.goto(i, 0); flashMic('انتقال إلى: ' + t); }
        else say('هل تقصد مشهد: ' + t + '؟', { label: 'اعرضه', fn: () => engine!.goto(i, 0) });
      },
    });
    voice.mode = store.get<VoiceMode>('voiceMode', 'commands');
    voice.follow = store.get('followAction', 'suggest');
    voice.prepare();
  }
  voice.setLesson(lesson);
  const micText = h('span', { class: 'mic-text' });
  const micDot = h('i', { class: 'mic-dot' });
  const micMode = h('b', { class: 'mic-mode' });
  micStatus.append(micDot, micMode, micText);
  function micUI(s: MicState, info?: string) {
    bMic.classList.toggle('on', s === 'listening');
    bMic.classList.toggle('busy', s === 'starting');
    bMic.innerHTML = icon(s === 'listening' || s === 'starting' ? 'mic' : 'micOff', 26);
    micStatus.hidden = s === 'off';
    micStatus.dataset.state = s;
    micMode.textContent = s === 'listening' ? (voice!.mode === 'follow' ? 'يتابع الشرح' : 'يستمع للأوامر') : s === 'starting' ? 'يجهّز الميكروفون' : s === 'unsupported' ? 'غير مدعوم' : s === 'error' ? 'تعذر' : '';
    if (info) { micText.textContent = info; if (s === 'error' || s === 'unsupported') say(info); }
    if (s === 'off') micText.textContent = '';
  }
  function flashMic(t: string) { micText.textContent = t; micText.classList.add('final'); }
  function toggleMic() {
    if (!voice) return;
    if (voice.mode === 'manual') { drawer.open('voice'); say('اختر وضع «الأوامر الصوتية» أو «متابعة الشرح» أولًا'); return; }
    if (voice.state === 'listening' || voice.state === 'starting') { voice.stop(); return; }
    if (!store.get('voiceConsent', false)) { consentDialog(() => { store.set('voiceConsent', true); voice!.start(); }); return; }
    voice.start();
  }
  micUI(voice.state);

  // ===== نافذة المعلم / جهاز التحكم =====
  link.on(m => {
    if (m.t === 'cmd') run(m.c, m.arg);
    if (m.t === 'hello' && lastState) link.send(lastState);
  });

  function teardown() {
    window.removeEventListener('keydown', onKey);
    ro.disconnect();
    engine?.destroy(); engine = null;
    voice?.stop();
    delete (window as any).__deeraRun;
  }
  (window as any).__deeraTeardown = teardown;

  function consentDialog(ok: () => void) {
    const w = h('div', { class: 'modal' },
      h('div', { class: 'modal-card' },
        h('h3', { text: 'قبل تشغيل الميكروفون' }),
        h('p', { text: 'يحوّل المتصفح كلامك إلى نص لتتعرف المنصة على أوامرك ومفاهيم الدرس. لا تحفظ دِيرَة أي تسجيل صوتي ولا ترسله إلى خادم خاص بها.' }),
        h('p', { class: 'muted', text: 'لكن خدمة التعرف نفسها يقدمها المتصفح أو المنصة المستضيفة: في Chrome تعالج Google الصوت على خوادمها، وفي Safari تعالجه Apple، وداخل claude.ai تعالجه خدمة الإملاء في Claude. لذلك يحتاج التعرف غالبًا إلى اتصال بالإنترنت.' }),
        h('div', { class: 'modal-acts' },
          (() => { const b = h('button', { class: 'btn-primary', type: 'button', text: 'موافق، شغّل الميكروفون' }); b.addEventListener('click', () => { w.remove(); ok(); }); return b; })(),
          (() => { const b = h('button', { class: 'btn-ghost', type: 'button', text: 'إلغاء' }); b.addEventListener('click', () => w.remove()); return b; })())));
    root.append(w);
  }
}

function cmdLabel(c: string) { const e = COMMANDS.find(([k]) => k === c); return e ? e[1][0] : c; }

function iconBtn(ic: string, label: string, fn: () => void, cls = '') {
  const b = h('button', { class: 'ib ' + cls, type: 'button', 'aria-label': label, title: label, html: icon(ic, 26) });
  b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
  return b;
}

/* ======================= القائمة الجانبية ======================= */
function makeDrawer(lesson: Lesson, unit: Unit, board: Board) {
  const tabs: [string, string, string][] = [
    ['scenes', 'task', 'مشاهد الدرس'], ['media', 'image', 'مكتبة الوسائط'], ['tools', 'pen', 'أدوات المعلم'], ['notes', 'note', 'ملاحظات المعلم'], ['voice', 'mic', 'التحكم الصوتي'], ['screens', 'screen', 'العرض والتحكم'],
  ];
  const body = h('div', { class: 'dr-body' });
  const nav = h('nav', { class: 'dr-tabs' });
  const el = h('aside', { class: 'drawer', 'aria-label': 'الأدوات الإضافية', hidden: true },
    h('div', { class: 'dr-head' }, h('b', { text: 'الأدوات' }), (() => { const b = h('button', { class: 'ib', type: 'button', 'aria-label': 'إغلاق', html: icon('close', 22) }); b.addEventListener('click', () => close()); return b; })()),
    nav, body);
  let cur = 'scenes';
  const run = (c: string, a?: any) => (window as any).__deeraRun?.(c, a);
  tabs.forEach(([id, ic, label]) => {
    const b = h('button', { class: 'dr-tab', type: 'button', html: icon(ic, 20) + `<span>${label}</span>`, dataset: { id } });
    b.addEventListener('click', () => render(id)); nav.append(b);
  });
  const kindLabel: Record<string, string> = { story: 'قصة', beforeafter: 'قبل وبعد', opening: 'افتتاحية', objectives: 'أهداف', narrative: 'تمهيد وشرح', definition: 'مفهوم', panels: 'إنفوجرافيك', items: 'عناصر', shahed: 'شاهد من الكويت', activities: 'ممارسات', quiz: 'تقويم', summary: 'ملخص بصري', references: 'مراجع الكتاب', map: 'خريطة', diagram: 'مخطط', motion: 'موشن جرافيك', timeline: 'خط زمني', chart: 'رسم بياني', compare: 'مقارنة', table: 'جدول', lens: 'عدسة المؤرخ', standards: 'معايير', project: 'مشروع', model3d: 'مجسم', ruler: 'بطاقة حاكم', density: 'محاكاة الكثافة' };

  function render(id: string) {
    cur = id;
    nav.querySelectorAll('.dr-tab').forEach(t => t.classList.toggle('on', (t as HTMLElement).dataset.id === id));
    body.innerHTML = '';
    if (id === 'scenes') {
      const ol = h('ol', { class: 'dr-scenes' });
      lesson.scenes.forEach((s, i) => {
        const b = h('button', { type: 'button', class: 'dr-scene' + (engine?.index === i ? ' on' : '') }, h('span', { class: 'dr-k', text: kindLabel[s.kind] || s.kind }), h('b', { text: s.title }));
        b.addEventListener('click', () => { run('goto', { scene: i, step: 0 }); if (innerWidth < 900) close(); });
        ol.append(h('li', {}, b));
      });
      body.append(ol);
    } else if (id === 'media') {
      const groups: Record<string, { src: string; alt: string; i: number; cap?: string }[]> = { 'الصور والرسوم': [], 'الخرائط': [], 'مشاهد الموشن (الفيديو)': [], 'الأنشطة والتقويم': [] };
      const seen = new Set<string>();
      lesson.scenes.forEach((s, i) => {
        if (s.kind === 'motion') groups['مشاهد الموشن (الفيديو)'].push({ src: s.frames?.find(f => f.media)?.media?.src || '', alt: s.title, i });
        if (s.kind === 'activities' || s.kind === 'quiz') groups['الأنشطة والتقويم'].push({ src: '', alt: s.title, i });
        const found = JSON.stringify(s).match(/"src":"(media\/[^"]+)","alt":"([^"]*)"/g) || [];
        for (const f of found) { const m = f.match(/"src":"([^"]+)","alt":"([^"]*)"/)!; if (seen.has(m[1])) continue; seen.add(m[1]); (s.kind === 'map' || /map|خريطة/.test(m[2]) ? groups['الخرائط'] : groups['الصور والرسوم']).push({ src: m[1], alt: m[2], i }); }
      });
      for (const [g, list] of Object.entries(groups)) {
        if (!list.length) continue;
        body.append(h('h4', { class: 'dr-h', text: g }));
        const grid = h('div', { class: 'dr-media' });
        for (const m of list) {
          const b = h('button', { type: 'button', class: 'dr-m' }, m.src ? h('img', { src: m.src, alt: m.alt, loading: 'lazy' }) : h('span', { class: 'dr-m-ph', html: icon('task', 28) }), h('span', { text: m.alt }));
          b.addEventListener('click', () => { if (m.src && g !== 'مشاهد الموشن (الفيديو)' && g !== 'الأنشطة والتقويم') openLens(m.src, m.alt); else run('goto', { scene: m.i, step: 0 }); });
          grid.append(b);
        }
        body.append(grid);
      }
    } else if (id === 'tools') {
      const t = (ic: string, label: string, desc: string, fn: () => void) => { const b = h('button', { type: 'button', class: 'dr-tool' }, h('span', { html: icon(ic, 26) }), h('span', {}, h('b', { text: label }), h('small', { text: desc }))); b.addEventListener('click', () => { fn(); close(); }); return b; };
      body.append(
        t('board', 'السبورة التفاعلية', 'لوح فارغ للكتابة والرسم', () => run('board')),
        t('pen', 'تجميد اللحظة', 'إيقاف المشهد والرسم فوقه', () => run('freeze')),
        t('focus', 'وضع التركيز', 'تعتيم المشهد وإبراز ما تشرحه (عجلة الفأرة لتغيير الحجم، نقرتان للخروج)', () => run('focus')),
        t('eye', 'أظهر الإجابات', 'إظهار إجابات المشهد الحالي', () => run('answer')),
        t('lens', 'عدسة المؤرخ', 'تكبير صورة المشهد وفحص تفاصيلها', () => run('image')),
      );
      const sp = h('div', { class: 'dr-speed' }, h('b', { html: icon('speed', 20) + ' سرعة الحركة' }));
      for (const v of [0.5, 0.75, 1, 1.5]) {
        const b = h('button', { type: 'button', class: 'chip' + ((engine?.speed ?? 1) === v ? ' on' : ''), text: v === 1 ? 'عادية' : toAr(v) + '×' });
        b.addEventListener('click', () => { run('speed', v); sp.querySelectorAll('.chip').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
        sp.append(b);
      }
      body.append(sp, h('div', { class: 'dr-keys' }, h('b', { text: 'اختصارات لوحة المفاتيح وأجهزة العرض' }),
        h('p', { text: '← أو PageDown أو المسافة: التالي · → أو PageUp: السابق · P: إيقاف/استئناف · R: إعادة المشهد · F: ملء الشاشة · W: السبورة · A: الإجابة · M: الميكروفون · B أو النقطة: شاشة سوداء · Esc: إغلاق' })));
    } else if (id === 'notes') {
      const i = engine?.index ?? 0; const s = lesson.scenes[i];
      body.append(h('h4', { class: 'dr-h', text: s.title }), h('p', { class: 'dr-note', text: s.notes || 'لا توجد ملاحظات لهذا المشهد.' }));
      const next = lesson.scenes[i + 1];
      if (next) body.append(h('h4', { class: 'dr-h', text: 'المشهد القادم' }), h('p', { class: 'dr-note', text: next.title }));
      const key = 'notes:' + lesson.id + ':' + s.id;
      const ta = h('textarea', { class: 'dr-ta', id: 'teacher-notes', placeholder: 'ملاحظاتك الخاصة على هذا المشهد (تُحفظ على هذا الجهاز فقط)' }) as HTMLTextAreaElement;
      ta.value = store.get(key, '');
      ta.addEventListener('input', () => store.set(key, ta.value));
      body.append(ta);
    } else if (id === 'voice') {
      const v = voice!;
      const sup = Voice.support();
      const modes: [VoiceMode, string, string][] = [
        ['manual', 'التحكم اليدوي', 'الأزرار ولوحة المفاتيح واللمس فقط. الميكروفون لا يعمل.'],
        ['commands', 'الأوامر الصوتية', 'قل: التالي، السابق، توقف، استمر، أعد المشهد، اعرض الخريطة، اعرض الصورة، شغّل الفيديو، أظهر الأسباب، أظهر النتائج، أظهر الإجابة، افتح النشاط، افتح السبورة، ملء الشاشة — أو «اعرض» متبوعة بمفهوم من الدرس.'],
        ['follow', 'متابعة الشرح الذكية', 'يستمع إلى شرحك ويتعرف على المفهوم الذي تتحدث عنه ثم يقترح المشهد المناسب أو ينتقل إليه.'],
      ];
      for (const [m, label, desc] of modes) {
        const b = h('button', { type: 'button', class: 'dr-mode' + (v.mode === m ? ' on' : '') }, h('b', { text: label }), h('small', { text: desc }));
        b.addEventListener('click', () => { v.mode = m; store.set('voiceMode', m); if (m === 'manual') v.stop(); render('voice'); });
        body.append(b);
      }
      if (v.mode === 'follow') {
        const f = h('div', { class: 'dr-speed' }, h('b', { text: 'عند التعرف على مفهوم:' }));
        for (const [k, l] of [['suggest', 'اقترح المشهد'], ['auto', 'انتقل تلقائيًا']] as const) {
          const b = h('button', { type: 'button', class: 'chip' + (v.follow === k ? ' on' : ''), text: l });
          b.addEventListener('click', () => { v.follow = k; store.set('followAction', k); render('voice'); });
          f.append(b);
        }
        const th = h('div', { class: 'dr-speed' }, h('b', { text: 'درجة الحذر من الانتقال الخاطئ:' }));
        for (const [val, l] of [[0.9, 'منخفضة'], [1.2, 'متوسطة'], [1.8, 'عالية']] as const) {
          const b = h('button', { type: 'button', class: 'chip' + (v.threshold === val ? ' on' : ''), text: l });
          b.addEventListener('click', () => { v.threshold = val; render('voice'); });
          th.append(b);
        }
        body.append(f, th);
      }
      body.append(h('div', { class: 'dr-support' },
        h('b', { text: 'توافق هذا الجهاز' }),
        h('p', { text: sup.dictation ? 'تعمل المنصة الآن داخل claude.ai: يستخدم الميكروفون خدمة الإملاء في Claude (متاحة في متصفحات Chromium لأعضاء المؤسسة).' : sup.web ? 'المتصفح يدعم التعرف على الكلام (Web Speech API).' : 'هذا المتصفح لا يدعم التعرف على الكلام. التحكم اليدوي يعمل بالكامل.' }),
        h('p', { class: 'muted', text: 'الأفضل: Chrome أو Edge على الحاسوب وأجهزة أندرويد. Safari على الآيباد والآيفون: يعمل في iPadOS 14.5 فأحدث بشرط تفعيل Siri والإملاء، ودقة العربية فيه أقل وقد يتوقف الاستماع بعد فترة صمت فيعيد النظام تشغيله تلقائيًا. Firefox: غير مدعوم.' }),
        h('p', { class: 'muted', text: 'لا تُحفظ أي تسجيلات صوتية. الكلمات المتعرف عليها تُستخدم لحظيًا ثم تُهمل.' })));
    } else if (id === 'screens') {
      const base = location.href.split('#')[0];
      const t = (ic: string, label: string, desc: string, fn: () => void) => { const b = h('button', { type: 'button', class: 'dr-tool' }, h('span', { html: icon(ic, 26) }), h('span', {}, h('b', { text: label }), h('small', { text: desc }))); b.addEventListener('click', fn); return b; };
      body.append(
        t('screen', 'العرض المزدوج: شاشة المعلم', 'افتح شاشة المعلم في نافذة ثانية (الملاحظات والمشهد القادم وأدوات التحكم)، واترك هذه النافذة على شاشة العرض للمتعلمين.', () => {
          const w = window.open(base + '#presenter', 'deera-presenter', 'width=1100,height=720');
          if (!w) showLink(base + '#presenter', 'تعذر فتح نافذة جديدة هنا. افتح هذا الرابط في تبويب آخر من المتصفح نفسه:');
        }),
        t('phone', 'هاتف المعلم: تحكم عن بعد', 'افتح الرابط نفسه على هاتفك مع #remote للتحكم بالعرض.', () => showLink(base + '#remote', 'افتح هذا الرابط على هاتفك:')),
        h('p', { class: 'muted dr-p', text: link.roomReady ? 'الاتصال بين الأجهزة متاح الآن عبر claude.ai (يلزم أن يفتح الهاتف الرابط بحساب يملك صلاحية على المنصة).' : 'التحكم من هاتف آخر يتطلب تشغيل المنصة داخل claude.ai، أو خادم ربط عند النشر المستقل. على الجهاز نفسه يعمل العرض المزدوج بين نافذتين دون أي خادم. البديل المضمون: جهاز تحكم بالعروض (Clicker) أو لوحة مفاتيح بلوتوث.' }),
      );
    }
  }
  function showLink(url: string, msg: string) {
    body.querySelector('.dr-linkbox')?.remove();
    const inp = h('input', { class: 'dr-url', id: 'share-url', value: url, readonly: true }) as HTMLInputElement;
    const copy = h('button', { type: 'button', class: 'chip', text: 'نسخ' });
    copy.addEventListener('click', () => { navigator.clipboard?.writeText(url).then(() => (copy.textContent = 'نُسخ'), () => { inp.select(); }); });
    body.append(h('div', { class: 'dr-linkbox' }, h('p', { text: msg }), inp, copy));
  }
  function open(id = cur) { el.hidden = false; render(id); gsap.fromTo(el, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: .35, ease: 'power3.out' }); }
  function close() { el.hidden = true; }
  return {
    el, open, close,
    toggle() { el.hidden ? open() : close(); },
    sync(i: number) { if (!el.hidden && (cur === 'scenes' || cur === 'notes')) render(cur); },
  };
}

/* ======================= عدسة المؤرخ ======================= */
export function openLens(src: string, alt: string, caption?: string) {
  const im = h('img', { src, alt, draggable: 'false' });
  const canvas = h('div', { class: 'lz-canvas' }, im);
  const loupe = h('div', { class: 'lz-loupe', hidden: true });
  let z = 1, x = 0, y = 0;
  const apply = () => { im.style.transform = `translate(${x}px, ${y}px) scale(${z})`; };
  const zoom = (f: number) => { z = Math.max(1, Math.min(6, z * f)); if (z === 1) { x = 0; y = 0; } apply(); };
  const btn = (ic: string, label: string, fn: () => void) => { const b = h('button', { class: 'ib', type: 'button', 'aria-label': label, title: label, html: ic.length < 12 ? icon(ic, 24) : ic }); b.addEventListener('click', e => { e.stopPropagation(); fn(); }); return b; };
  let loupeOn = false;
  const w = h('div', { class: 'lz', role: 'dialog', 'aria-label': 'عدسة المؤرخ' },
    canvas, loupe,
    h('div', { class: 'lz-bar' },
      h('div', { class: 'lz-t' }, h('small', { text: 'عدسة المؤرخ' }), h('b', { text: caption || alt })),
      btn('<b style="font-size:26px">+</b>', 'تكبير', () => zoom(1.4)),
      btn('<b style="font-size:26px">−</b>', 'تصغير', () => zoom(1 / 1.4)),
      btn('lens', 'المكبّر', () => { loupeOn = !loupeOn; loupe.hidden = !loupeOn; }),
      btn('close', 'إغلاق', () => closeIt())));
  function closeIt() { gsap.to(w, { opacity: 0, duration: .25, onComplete: () => w.remove() }); window.removeEventListener('keydown', esc, true); }
  const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); closeIt(); } };
  window.addEventListener('keydown', esc, true);
  // سحب وتكبير باللمس والفأرة
  const pts = new Map<number, { x: number; y: number }>();
  let last = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  canvas.addEventListener('pointermove', e => {
    if (loupeOn) {
      const r = im.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      loupe.style.left = e.clientX + 'px'; loupe.style.top = e.clientY + 'px';
      loupe.style.backgroundImage = `url("${src}")`;
      loupe.style.backgroundSize = `${r.width * 3}px ${r.height * 3}px`;
      loupe.style.backgroundPosition = `${-px * r.width * 3 + 110}px ${-py * r.height * 3 + 110}px`;
    }
    const p = pts.get(e.pointerId); if (!p) return;
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]; const d0 = Math.hypot(a.x - b.x, a.y - b.y);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [c, d] = [...pts.values()]; const d1 = Math.hypot(c.x - d.x, c.y - d.y);
      if (d0 > 0) zoom(d1 / d0);
      return;
    }
    if (z > 1 && !loupeOn) { x += e.clientX - p.x; y += e.clientY - p.y; apply(); }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  const up = (e: PointerEvent) => { pts.delete(e.pointerId); const now = Date.now(); if (now - last < 300) zoom(z > 1 ? 0 : 2.2); last = now; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => pts.delete(e.pointerId));
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  document.body.append(w);
  gsap.fromTo(w, { opacity: 0 }, { opacity: 1, duration: .3 });
  gsap.fromTo(im, { scale: .92 }, { scale: 1, duration: .5, ease: 'power3.out', clearProps: 'transform' });
}

/* ======================= شاشة المعلم (العرض المزدوج) ======================= */
export function presenter() {
  const root = app(); root.className = 'view-presenter'; root.innerHTML = '';
  const cur = h('div', { class: 'pr-cur' }); const nxt = h('div', { class: 'pr-next' }); const notes = h('div', { class: 'pr-notes' });
  const meta = h('div', { class: 'pr-meta' }); const list = h('ol', { class: 'pr-list' });
  const clock = h('div', { class: 'pr-clock' });
  const t0 = Date.now();
  setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); clock.textContent = toAr(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); }, 1000);
  const b = (ic: string, label: string, c: string, cls = '') => { const x = h('button', { class: 'pr-btn ' + cls, type: 'button', html: icon(ic, 30) + `<span>${label}</span>` }); x.addEventListener('click', () => link.send({ t: 'cmd', c })); return x; };
  root.append(h('main', { class: 'pr' },
    h('header', { class: 'pr-h' }, h('b', { text: 'دِيرَة | شاشة المعلم' }), clock),
    h('section', { class: 'pr-main' }, meta, cur, h('h4', { text: 'ملاحظات المعلم' }), notes, h('h4', { text: 'المشهد القادم' }), nxt),
    h('aside', { class: 'pr-side' }, list),
    h('nav', { class: 'pr-ctrl' }, b('prev', 'السابق', 'prev'), b('pause', 'إيقاف/استئناف', 'toggle'), b('replay', 'إعادة', 'replay'), b('eye', 'الإجابة', 'answer'), b('board', 'السبورة', 'board'), b('next', 'التالي', 'next', 'primary'))));
  const wait = h('p', { class: 'pr-wait', text: 'بانتظار شاشة العرض… افتح الدرس في النافذة الأخرى.' }); cur.append(wait);
  link.on(m => {
    if (m.t !== 'state') return;
    meta.textContent = `${m.title} · المشهد ${toAr(m.scene + 1)} من ${toAr(m.total)} · المرحلة ${toAr(m.step)} من ${toAr(m.steps)}`;
    cur.textContent = m.sceneTitle; nxt.textContent = m.nextTitle; notes.textContent = m.notes || '—';
    list.innerHTML = '';
    m.scenes.forEach((t, i) => { const x = h('li', { class: i === m.scene ? 'on' : '' }, h('button', { type: 'button', text: t })); x.firstChild!.addEventListener('click', () => link.send({ t: 'cmd', c: 'goto', arg: { scene: i, step: 0 } })); list.append(x); });
  });
  link.send({ t: 'hello', role: 'presenter' });
  window.addEventListener('keydown', e => { if (['ArrowLeft', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); link.send({ t: 'cmd', c: 'next' }); } if (['ArrowRight', 'PageUp'].includes(e.key)) { e.preventDefault(); link.send({ t: 'cmd', c: 'prev' }); } });
}

/* ======================= هاتف المعلم (تحكم عن بعد) ======================= */
export function remote() {
  const root = app(); root.className = 'view-remote'; root.innerHTML = '';
  const st = h('div', { class: 'rm-state', text: 'جارٍ الاتصال بشاشة العرض…' });
  const b = (ic: string, label: string, c: string, cls = '') => { const x = h('button', { class: 'rm-btn ' + cls, type: 'button', html: icon(ic, 34) + `<span>${label}</span>` }); x.addEventListener('click', () => { link.send({ t: 'cmd', c }); navigator.vibrate?.(15); }); return x; };
  root.append(h('main', { class: 'rm' },
    h('header', {}, h('b', { text: 'دِيرَة | جهاز التحكم' })), st,
    h('div', { class: 'rm-grid' }, b('next', 'التالي', 'next', 'primary'), b('prev', 'السابق', 'prev'), b('pause', 'إيقاف/استئناف', 'toggle'), b('replay', 'إعادة المشهد', 'replay'), b('eye', 'الإجابة', 'answer'), b('map', 'الخريطة', 'map'), b('film', 'شغّل المقطع', 'video'), b('board', 'السبورة', 'board')),
    h('p', { class: 'rm-note', text: 'يعمل بين الأجهزة عند فتح المنصة داخل claude.ai بالحساب نفسه، أو بين تبويبين في المتصفح نفسه.' }),
    (() => { const x = h('button', { class: 'rm-home', type: 'button', text: 'العودة إلى المنصة' }); x.addEventListener('click', () => { location.hash = ''; }); return x; })()));
  link.on(m => { if (m.t === 'state') st.textContent = `${m.title} — ${m.sceneTitle} (${toAr(m.scene + 1)}/${toAr(m.total)})`; });
  setTimeout(() => link.send({ t: 'hello', role: 'remote' }), 800);
}

/* ======================= دليل المعلم المختصر ======================= */
export function guide() {
  const w = h('div', { class: 'modal' }, h('div', { class: 'modal-card modal-card--wide' },
    h('h3', { text: 'دليل المعلم المختصر' }),
    h('ol', { class: 'guide' },
      h('li', { text: 'اختر الوحدة، ثم الدرس، ثم اضغط «ابدأ الشرح».' }),
      h('li', { text: 'كل ضغطة على «التالي» تُظهر معلومة واحدة، فأنت من يحدد التوقيت. «السابق» يعيدها.' }),
      h('li', { text: 'اضغط أي صورة لفتحها في «عدسة المؤرخ» والتكبير عليها. اضغط أي بطاقة لإبرازها وتعتيم ما حولها.' }),
      h('li', { text: 'الإجابات مخفية دائمًا حتى تضغط «أظهر الإجابة». الإجابة الرسمية من نص الكتاب تظهر بلون أخضر، والاستنتاجية المقترحة بلون ذهبي مع تنبيه.' }),
      h('li', { text: 'زر القائمة يفتح: مشاهد الدرس، مكتبة الوسائط، السبورة، تجميد اللحظة، وضع التركيز، السرعة، ملاحظات المعلم، أوضاع الصوت، والعرض المزدوج.' }),
      h('li', { text: 'للتحكم الصوتي: اختر وضعًا من القائمة ثم اضغط الميكروفون. يظهر شريط أعلى الشاشة يبيّن حالة الاستماع وما سمعه النظام.' }),
      h('li', { text: 'تحفظ المنصة آخر مشهد وصلت إليه على هذا الجهاز، وتعرض «استكمال الشرح» في الشاشة الرئيسية.' }),
      h('li', { text: 'أجهزة التحكم بالعروض تعمل مباشرة: التالي/السابق، والنقطة لشاشة سوداء.' })),
    (() => { const b = h('button', { class: 'btn-primary', type: 'button', text: 'تم' }); b.addEventListener('click', () => w.remove()); return b; })()));
  document.body.append(w);
}

export function logoSVG() {
  // شعار دِيرَة: قوس باب كويتي قديم يحتضن مسارًا يتحول إلى خط زمني
  return `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
    <path d="M10 58V30a22 22 0 0 1 44 0v28" fill="none" stroke="var(--gold)" stroke-width="3.2"/>
    <path d="M18 58V32a14 14 0 0 1 28 0v26" fill="var(--green-700)" stroke="var(--gold)" stroke-width="1.6"/>
    <path d="M22 50c6-2 8-10 14-12s6 4 6 4" fill="none" stroke="var(--gold-soft)" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="22" cy="50" r="2.6" fill="var(--gold-soft)"/><circle cx="42" cy="42" r="2.6" fill="var(--gold-soft)"/>
    <path d="M6 58h52" stroke="var(--gold)" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}
