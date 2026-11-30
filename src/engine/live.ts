// DEERA LIVE | محرك المشهد المستجيب
// يدير مشاهد الدرس: الظهور التدريجي، الانتقال السينمائي، الإيقاف والاستئناف، السرعة، والقفز إلى أي عنصر.
// المعلم هو من يحدد توقيت كل معلومة: لا شيء ينتقل تلقائيًا إلا إذا ضغط المعلم «تشغيل» داخل مشهد موشن.
import gsap from 'gsap';
import type { Lesson, Scene } from '../core/types';
import { h } from '../core/dom';
import { RENDERERS } from '../scenes';

export interface SceneView {
  el: HTMLElement;
  steps: number;                         // عدد مراحل الظهور بعد الحالة الأولى
  show(step: number, instant?: boolean): void;
  enter?(): void;
  leave?(): void;
  /** أوامر خاصة بالمشهد (مثل: أظهر الإجابة، اعرض الخريطة، شغّل) — ترجع true إن نُفّذت */
  action?(name: string, arg?: any): boolean;
  playing?(): boolean;
  stepLabels?: string[];
}

export interface Ctx {
  lesson: Lesson;
  unitColor: string;
  engine: DeeraLive;
  openLens(src: string, alt: string, caption?: string): void;
}

type Listener = (s: { scene: number; step: number; steps: number; total: number; playing: boolean }) => void;

export class DeeraLive {
  lesson: Lesson;
  stage: HTMLElement;
  views: (SceneView | null)[] = [];
  index = 0;
  step = 0;
  paused = false;
  speed = 1;
  private listeners: Listener[] = [];
  ctx: Ctx;
  private current: SceneView | null = null;

  constructor(stage: HTMLElement, lesson: Lesson, ctxExtra: Omit<Ctx, 'lesson' | 'engine'>) {
    this.stage = stage;
    this.lesson = lesson;
    this.ctx = { lesson, engine: this, ...ctxExtra } as Ctx;
    this.views = lesson.scenes.map(() => null);
  }

  on(fn: Listener) { this.listeners.push(fn); }
  emit() {
    const v = this.current;
    for (const fn of this.listeners) fn({ scene: this.index, step: this.step, steps: v?.steps ?? 0, total: this.lesson.scenes.length, playing: !this.paused });
  }

  get scene(): Scene { return this.lesson.scenes[this.index]; }

  private build(i: number): SceneView {
    if (this.views[i]) return this.views[i]!;
    const sc = this.lesson.scenes[i];
    const r = RENDERERS[sc.kind];
    let v: SceneView;
    try {
      v = r ? r(sc, this.ctx) : fallback(sc);
    } catch (e) {
      console.error('scene render failed', sc.id, e);
      v = fallback(sc);
    }
    v.el.classList.add('scene', 'scene--' + sc.kind);
    v.el.dataset.scene = sc.id;
    this.views[i] = v;
    return v;
  }

  /** تحميل مسبق لصور المشهد التالي */
  private preload(i: number) {
    const sc = this.lesson.scenes[i];
    if (!sc) return;
    const srcs = JSON.stringify(sc).match(/media\/[^"]+?\.(?:jpg|png|webp|svg)/g) || [];
    for (const s of srcs.slice(0, 8)) { const im = new Image(); im.decoding = 'async'; im.src = s; }
  }

  goto(i: number, step = 0, dir: 1 | -1 = 1) {
    i = Math.max(0, Math.min(this.lesson.scenes.length - 1, i));
    const prev = this.current;
    const next = this.build(i);
    const same = prev === next;
    this.index = i;
    if (!same) {
      if (prev) {
        prev.leave?.();
        const old = prev.el;
        gsap.to(old, { opacity: 0, scale: dir > 0 ? 1.03 : 0.97, filter: 'blur(4px)', duration: 0.55, ease: 'power2.in', onComplete: () => old.remove() });
      }
      this.stage.append(next.el);
      gsap.fromTo(next.el, { opacity: 0, scale: dir > 0 ? 0.97 : 1.03, filter: 'blur(6px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.8, ease: 'power3.out', clearProps: 'filter,transform' });
      this.current = next;
      fitScene(next.el);
      (document as any).fonts?.ready?.then(() => fitScene(next.el));
      next.enter?.();
    }
    this.step = Math.max(0, Math.min(next.steps, step));
    next.show(this.step, false);
    this.preload(i + 1);
    this.emit();
  }

  next() {
    const v = this.current;
    if (v && this.step < v.steps) { this.step++; v.show(this.step); this.emit(); return; }
    if (this.index < this.lesson.scenes.length - 1) this.goto(this.index + 1, 0, 1);
  }
  prev() {
    const v = this.current;
    if (v && this.step > 0) { this.step--; v.show(this.step); this.emit(); return; }
    if (this.index > 0) {
      const pv = this.build(this.index - 1);
      this.goto(this.index - 1, pv.steps, -1);
    }
  }
  replay() {
    const v = this.current; if (!v) return;
    v.leave?.();
    v.show(0, true);
    this.step = 0;
    gsap.fromTo(v.el, { opacity: 0.2 }, { opacity: 1, duration: 0.5 });
    v.enter?.();
    v.show(0);
    this.emit();
  }
  /** إظهار المشهد كاملًا دفعة واحدة */
  revealAll() { const v = this.current; if (!v) return; this.step = v.steps; v.show(v.steps); this.emit(); }

  togglePause(force?: boolean) {
    this.paused = force ?? !this.paused;
    if (this.paused) gsap.globalTimeline.pause(); else gsap.globalTimeline.resume();
    this.stage.classList.toggle('is-paused', this.paused);
    this.emit();
  }
  setSpeed(s: number) { this.speed = s; gsap.globalTimeline.timeScale(s); this.emit(); }

  action(name: string, arg?: any): boolean {
    return !!this.current?.action?.(name, arg);
  }
  findScene(pred: (s: Scene) => boolean): number { return this.lesson.scenes.findIndex(pred); }
  destroy() { this.current?.leave?.(); this.stage.innerHTML = ''; gsap.globalTimeline.resume(); gsap.globalTimeline.timeScale(1); }
}

/** ملاءمة المحتوى الطويل داخل الإطار 16:9 دون قص: تصغير متدرج حتى حد أدنى مقروء */
export function fitScene(el: HTMLElement) {
  el.style.removeProperty('zoom');
  const over = () => el.scrollHeight > el.clientHeight + 4 || Array.from(el.querySelectorAll<HTMLElement>('.cmp-col, .pan, .sh-scroll, .std-body, .proj-body, .it, .rl-card')).some(x => x.scrollHeight > x.clientHeight + 4);
  let z = 1;
  while (over() && z > 0.72) { z -= 0.04; (el.style as any).zoom = String(z); }
}

function fallback(sc: Scene): SceneView {
  const el = h('section', {}, h('h2', { class: 'sc-title', text: sc.title }));
  return { el, steps: 0, show() { } };
}
