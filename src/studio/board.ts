// السبورة التفاعلية وتجميد اللحظة — طبقة رسم فوق المشهد بإحداثيات المشهد (1600×900)
import { h, icon } from '../core/dom';

type Tool = 'pen' | 'marker' | 'eraser' | 'arrow' | 'rect' | 'circle';
interface Stroke { tool: Tool; color: string; w: number; pts: [number, number][]; }

export class Board {
  el: HTMLElement;
  private cv: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;
  private strokes: Stroke[] = [];
  private redoStack: Stroke[] = [];
  private tool: Tool = 'pen';
  private color = '#c0392b';
  private cur: Stroke | null = null;
  open = false;
  blank = false;
  onClose: () => void = () => { };

  tb!: HTMLElement;
  constructor(host: HTMLElement, toolHost: HTMLElement = host) {
    this.cv = h('canvas', { width: 1600, height: 900, class: 'bd-canvas' });
    this.g = this.cv.getContext('2d')!;
    const tb = h('div', { class: 'bd-tools', role: 'toolbar', 'aria-label': 'أدوات السبورة' });
    const tools: [Tool, string, string][] = [['pen', 'pen', 'قلم'], ['marker', 'marker', 'تمييز'], ['eraser', 'eraser', 'ممحاة'], ['arrow', 'arrow', 'سهم'], ['rect', 'rect', 'مستطيل'], ['circle', 'circle', 'دائرة']];
    for (const [t, ic, label] of tools) {
      const b = h('button', { class: 'bd-btn' + (t === 'pen' ? ' on' : ''), type: 'button', title: label, 'aria-label': label, html: icon(ic, 22) });
      b.addEventListener('click', () => { this.tool = t; tb.querySelectorAll('.bd-btn[data-t]').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
      b.dataset.t = t; tb.append(b);
    }
    tb.append(h('span', { class: 'bd-sep' }));
    for (const c of ['#c0392b', '#1f5e8c', '#17473a', '#c5a059', '#111111', '#ffffff']) {
      const b = h('button', { class: 'bd-color' + (c === this.color ? ' on' : ''), type: 'button', style: { background: c }, 'aria-label': 'لون' });
      b.addEventListener('click', () => { this.color = c; tb.querySelectorAll('.bd-color').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
      tb.append(b);
    }
    tb.append(h('span', { class: 'bd-sep' }));
    const act = (ic: string, label: string, fn: () => void) => { const b = h('button', { class: 'bd-btn', type: 'button', title: label, 'aria-label': label, html: icon(ic, 22) }); b.addEventListener('click', fn); tb.append(b); };
    act('undo', 'تراجع', () => this.undo());
    act('redo', 'إعادة', () => this.redo());
    act('trash', 'مسح الكل', () => { this.strokes = []; this.redoStack = []; this.draw(); });
    act('close', 'إغلاق السبورة', () => this.hide());
    this.el = h('div', { class: 'bd', hidden: true }, this.cv);
    this.tb = tb; tb.hidden = true;
    host.append(this.el); toolHost.append(tb);
    this.bind();
  }
  private pos(e: PointerEvent): [number, number] {
    const r = this.cv.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * 1600, (e.clientY - r.top) / r.height * 900];
  }
  private bind() {
    this.cv.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      this.cv.setPointerCapture(e.pointerId);
      const w = this.tool === 'marker' ? 26 : this.tool === 'eraser' ? 40 : 5;
      this.cur = { tool: this.tool, color: this.color, w, pts: [this.pos(e)] };
      this.strokes.push(this.cur); this.redoStack = [];
    });
    this.cv.addEventListener('pointermove', e => {
      if (!this.cur) return;
      const p = this.pos(e);
      if (['arrow', 'rect', 'circle'].includes(this.cur.tool)) this.cur.pts[1] = p; else this.cur.pts.push(p);
      this.draw();
    });
    const end = () => { this.cur = null; };
    this.cv.addEventListener('pointerup', end); this.cv.addEventListener('pointercancel', end);
  }
  draw() {
    const g = this.g; g.clearRect(0, 0, 1600, 900);
    if (this.blank) { g.fillStyle = '#f7f2e6'; g.fillRect(0, 0, 1600, 900); g.strokeStyle = 'rgba(23,71,58,.08)'; g.lineWidth = 1; for (let y = 60; y < 900; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(1600, y); g.stroke(); } }
    for (const s of this.strokes) {
      g.save();
      g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = s.w; g.strokeStyle = s.color;
      if (s.tool === 'marker') g.globalAlpha = .35;
      if (s.tool === 'eraser') { g.globalCompositeOperation = this.blank ? 'source-over' : 'destination-out'; g.strokeStyle = this.blank ? '#f7f2e6' : '#000'; }
      const [a, b] = [s.pts[0], s.pts[1] || s.pts[0]];
      g.beginPath();
      if (s.tool === 'rect') g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
      else if (s.tool === 'circle') { g.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, Math.PI * 2); g.stroke(); }
      else if (s.tool === 'arrow') {
        g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        g.beginPath(); g.moveTo(b[0], b[1]);
        g.lineTo(b[0] - 26 * Math.cos(ang - .45), b[1] - 26 * Math.sin(ang - .45));
        g.lineTo(b[0] - 26 * Math.cos(ang + .45), b[1] - 26 * Math.sin(ang + .45)); g.closePath(); g.fillStyle = s.color; g.fill();
      } else { g.moveTo(a[0], a[1]); for (const p of s.pts) g.lineTo(p[0], p[1]); g.stroke(); }
      g.restore();
    }
  }
  undo() { const s = this.strokes.pop(); if (s) this.redoStack.push(s); this.draw(); }
  redo() { const s = this.redoStack.pop(); if (s) this.strokes.push(s); this.draw(); }
  show(blank: boolean) { this.blank = blank; this.open = true; this.el.hidden = false; this.tb.hidden = false; this.el.classList.toggle('is-blank', blank); this.draw(); }
  hide() { this.open = false; this.el.hidden = true; this.tb.hidden = true; this.onClose(); }
  clear() { this.strokes = []; this.redoStack = []; this.draw(); }
}
