// نظام التحكم الصوتي — ثلاثة أوضاع: يدوي / أوامر صوتية / متابعة الشرح الذكية
// المصادر الممكنة للتعرف على الكلام:
//  ١) قدرة «dictation» في منصة claude.ai (عند تشغيل المعاينة هناك): المنصة تحوّل الصوت نصًا وتسلّم الصفحة الكلمات فقط.
//  ٢) Web Speech API في المتصفح (Chrome/Edge/Safari): الصوت يُعالج غالبًا على خوادم مزوّد المتصفح (Google أو Apple).
// لا تخزن المنصة أي تسجيل صوتي، ولا ترسله إلى أي خادم خاص بها.
import type { Lesson, Scene } from '../core/types';
import { matchCommand, tokens, norm, type Cmd } from './arabic';

export type VoiceMode = 'manual' | 'commands' | 'follow';
export type FollowAction = 'suggest' | 'auto';
export type MicState = 'off' | 'starting' | 'listening' | 'error' | 'unsupported';

interface Adapter { start(): Promise<void>; stop(): Promise<void>; name: string; }

export interface VoiceEvents {
  onState(s: MicState, info?: string): void;
  onText(t: string, final: boolean): void;
  onCommand(c: Cmd, heard: string): void;
  onConcept(sceneIndex: number, score: number, heard: string, auto: boolean): void;
}

/** فهرس المفاهيم: كلمات مفتاحية لكل مشهد مستخرجة من الكتاب + عنوانه ونصوصه */
export function buildConceptIndex(lesson: Lesson) {
  return lesson.scenes.map((sc, i) => {
    const kw = (sc.voice || []).map(k => ({ raw: k, toks: tokens(k) }));
    const bag = new Set(tokens([sc.title, sc.term || '', ...(sc.items || []).map(x => x.title)].join(' ')));
    return { i, kw, bag, sc };
  });
}

export function scoreConcepts(index: ReturnType<typeof buildConceptIndex>, text: string) {
  const t = tokens(text);
  const tset = new Set(t);
  const joined = ' ' + t.join(' ') + ' ';
  return index.map(e => {
    let sc = 0;
    for (const k of e.kw) {
      if (!k.toks.length) continue;
      const phrase = ' ' + k.toks.join(' ') + ' ';
      if (joined.includes(phrase)) sc += 1 + 0.6 * (k.toks.length - 1); // العبارة كاملة
      else { const hit = k.toks.filter(x => tset.has(x)).length; if (hit / k.toks.length >= 0.67 && k.toks.length > 1) sc += 0.5; }
    }
    let bagHits = 0; for (const x of tset) if (x.length > 2 && e.bag.has(x)) bagHits++;
    sc += Math.min(bagHits, 3) * 0.2;
    return { i: e.i, score: sc };
  }).sort((a, b) => b.score - a.score);
}

export class Voice {
  mode: VoiceMode = 'manual';
  follow: FollowAction = 'suggest';
  threshold = 1.2;              // درجة الثقة الدنيا للانتقال
  private adapter: Adapter | null = null;
  private ev: VoiceEvents;
  private buffer: string[] = [];
  private lastCmd = { c: '', t: 0 };
  private lastConcept = { i: -1, t: 0 };
  private cooldown = new Map<number, number>();
  index: ReturnType<typeof buildConceptIndex> = [];
  current = 0;
  state: MicState = 'off';
  source = '';

  constructor(ev: VoiceEvents) { this.ev = ev; }

  setLesson(l: Lesson) { this.index = buildConceptIndex(l); this.cooldown.clear(); }

  static support(): { web: boolean; dictation: boolean } {
    const w = window as any;
    return { web: !!(w.SpeechRecognition || w.webkitSpeechRecognition), dictation: !!w.claude?.use };
  }

  private setState(s: MicState, info?: string) { this.state = s; this.ev.onState(s, info); }

  /** يجب استدعاؤها مباشرة من ضغطة المعلم */
  start(): Promise<void> {
    if (this.state === 'listening' || this.state === 'starting') return Promise.resolve();
    // لا انتظار قبل بدء الاستماع: يجب أن يبقى ضمن ضغطة المعلم نفسها
    this.adapter = this.adapter || this.pickAdapter();
    if (!this.adapter) { this.setState('unsupported', 'المتصفح لا يدعم التعرف على الكلام. يمكنك متابعة الشرح بالتحكم اليدوي.'); return Promise.resolve(); }
    this.source = this.adapter.name;
    let p: Promise<void>;
    try { p = this.adapter.start(); } catch (e) { p = Promise.reject(e); }
    this.setState('starting');
    return p.catch((e: any) => this.setState('error', explain(e)));
  }
  async stop() { try { await this.adapter?.stop(); } catch { } this.setState('off'); }

  private dictation: any = null;
  private dictationTried = false;
  /** يُستدعى مبكرًا ليصبح start() متزامنًا مع ضغطة المعلم كما تتطلب منصة claude.ai */
  async prepare() {
    const w = window as any;
    if (!this.dictationTried && w.claude?.use) {
      this.dictationTried = true;
      try { this.dictation = await w.claude.use('dictation'); } catch { this.dictation = null; }
    }
  }

  private pickAdapter(): Adapter | null {
    if (this.dictation) return this.dictationAdapter(this.dictation);
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (SR) return this.webAdapter(SR);
    return null;
  }

  private dictationAdapter(d: any): Adapter {
    let wired = false;
    return {
      name: 'claude-dictation',
      start: () => {
        if (!wired) {
          wired = true;
          d.onPartial(({ text }: any) => this.ev.onText(text, false));
          d.onFinal(({ text }: any) => this.handle(text));
          d.onState(({ state, reason }: any) => {
            if (state === 'listening') this.setState('listening');
            else if (state === 'idle') this.setState(reason && reason !== 'stopped' && reason !== 'viewer_stopped' ? 'error' : 'off', reason ? explain({ code: reason }) : undefined);
          });
        }
        return d.start({ language: 'ar' });
      },
      stop: () => d.stop(),
    };
  }

  private webAdapter(SR: any): Adapter {
    let rec: any = null; let want = false;
    const make = () => {
      rec = new SR();
      rec.lang = 'ar-KW';
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 3;
      rec.onstart = () => this.setState('listening');
      rec.onresult = (e: any) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          const alts = Array.from(r).map((a: any) => a.transcript);
          if (r.isFinal) this.handle(alts[0], alts.slice(1)); else this.ev.onText(alts[0], false);
        }
      };
      rec.onerror = (e: any) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return;
        if (e.error === 'language-not-supported') { rec.lang = 'ar-SA'; return; }
        want = false; this.setState('error', explain({ code: e.error }));
      };
      rec.onend = () => { if (want) { try { rec.start(); } catch { setTimeout(() => want && rec.start(), 400); } } else if (this.state !== 'error') this.setState('off'); };
    };
    return {
      name: 'web-speech',
      start: () => { make(); want = true; rec.start(); return Promise.resolve(); },
      stop: async () => { want = false; try { rec?.stop(); } catch { } },
    };
  }

  /** معالجة عبارة مكتملة */
  handle(text: string, alts: string[] = []) {
    this.ev.onText(text, true);
    if (this.mode === 'manual') return;
    const now = Date.now();
    const cmd = matchCommand(text) || alts.map(a => matchCommand(a)).find(Boolean) || null;
    if (cmd) {
      // منع الاستجابة المتكررة لنفس الأمر خلال ثانيتين
      if (this.lastCmd.c === cmd && now - this.lastCmd.t < 2000) return;
      this.lastCmd = { c: cmd, t: now };
      this.ev.onCommand(cmd, text);
      this.buffer = [];
      return;
    }
    if (this.mode !== 'follow' && this.mode !== 'commands') return;
    // المستوى الثاني والثالث: التعرف على المفهوم من الشرح
    this.buffer.push(text);
    if (this.buffer.length > 3) this.buffer.shift();
    const window = this.buffer.join(' ');
    const ranked = scoreConcepts(this.index, window);
    const best = ranked[0], second = ranked[1];
    if (!best || best.score < this.threshold) return;
    if (second && best.score - second.score < 0.4) return;           // التباس بين مشهدين
    if (best.i === this.current) return;
    const cd = this.cooldown.get(best.i) || 0;
    if (now - cd < 25000) return;                                     // لا تكرار للمشهد نفسه
    if (this.lastConcept.i === best.i && now - this.lastConcept.t < 25000) return;
    // في وضع الأوامر: لا يُقترح المفهوم إلا إذا ذُكر بصيغة صريحة («انتقل إلى…/اعرض…»)
    if (this.mode === 'commands' && !/(انتقل|روح|اذهب|افتح|اعرض|ورني|وريني|طلع)/.test(norm(text))) return;
    this.cooldown.set(best.i, now);
    this.lastConcept = { i: best.i, t: now };
    this.buffer = [];
    this.ev.onConcept(best.i, best.score, text, this.mode === 'commands' || this.follow === 'auto');
  }
}

function explain(e: any): string {
  const c = e?.code || e?.error || e?.name || '';
  const m: Record<string, string> = {
    'not-allowed': 'لم يُسمح باستخدام الميكروفون. اسمح به من إعدادات المتصفح.',
    'service-not-allowed': 'خدمة التعرف على الكلام غير متاحة في هذا المتصفح أو الجهاز.',
    'audio-capture': 'لم يُعثر على ميكروفون.',
    'network': 'التعرف على الكلام يحتاج اتصالًا بالإنترنت في هذا المتصفح.',
    not_granted: 'لم يُسمح بالإملاء الصوتي لهذه الصفحة.',
    dismissed: 'أُغلق طلب الإذن دون موافقة.',
    unavailable: 'الإملاء الصوتي غير متاح لهذا الحساب أو هذه اللغة.',
    rate_limited: 'الخدمة مشغولة الآن، حاول بعد لحظات.',
    upstream_error: 'تعذر الوصول إلى الميكروفون أو خدمة التعرف.',
    hidden: 'توقف الاستماع لأن الصفحة أصبحت مخفية.',
    time_limit: 'انتهت مدة جلسة الاستماع (٦٠ دقيقة).',
    no_gesture: 'اضغط زر الميكروفون لبدء الاستماع.',
  };
  return m[c] || 'تعذر تشغيل التحكم الصوتي. التحكم اليدوي يعمل كالمعتاد.';
}
