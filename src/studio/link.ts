// قناة الربط بين النوافذ والأجهزة: العرض المزدوج والتحكم عن بعد
// - BroadcastChannel: بين نافذتين/تبويبين في المتصفح نفسه (شاشة المعلم + شاشة المتعلمين).
// - قدرة «room» في claude.ai: بين أجهزة مختلفة تفتح الرابط نفسه (هاتف المعلم كجهاز تحكم) عند تشغيل المنصة داخل claude.ai.
export type Msg =
  | { t: 'cmd'; c: string; arg?: any }
  | { t: 'state'; lesson: string; title: string; scene: number; step: number; steps: number; total: number; sceneTitle: string; nextTitle: string; notes: string; playing: boolean; scenes: string[] }
  | { t: 'hello'; role: string };

export class Link {
  private bc: BroadcastChannel | null = null;
  private room: any = null;
  private handlers: ((m: Msg) => void)[] = [];
  roomReady = false;
  constructor() {
    try { this.bc = new BroadcastChannel('deera-live'); this.bc.onmessage = e => this.recv(e.data); } catch { }
    const w = window as any;
    if (w.claude?.use) {
      w.claude.use('room').then((r: any) => {
        if (!r) return;
        this.room = r; this.roomReady = true;
        r.on('deera', (m: any) => { if (!m.isMe && m.data) this.recv(m.data); });
      }).catch(() => { });
    }
  }
  private recv(m: Msg) { for (const fn of this.handlers) fn(m); }
  on(fn: (m: Msg) => void) { this.handlers.push(fn); }
  send(m: Msg) {
    try { this.bc?.postMessage(m); } catch { }
    if (this.room) this.room.emit('deera', m).catch(() => { });
  }
}
