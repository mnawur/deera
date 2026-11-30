// اختبار تراجعي: كل الدروس × أحجام شاشات متعددة — أخطاء التشغيل، تجاوز المحتوى لحدود المسرح، التمرير الأفقي
const { chromium } = require('playwright');
const fs = require('fs');
const VIEWPORTS = { 'حاسوب 1600×900': [1600, 900], 'سبورة ذكية 1920×1080': [1920, 1080], 'آيباد أفقي 1180×820': [1180, 820], 'آيباد عمودي 820×1180': [820, 1180], 'جوال 390×844': [390, 844] };
(async () => {
  const ids = process.argv[2].split(',');
  const vps = process.argv[3] ? process.argv[3].split('|') : Object.keys(VIEWPORTS);
  const b = await chromium.launch();
  const results = [];
  for (const vp of vps) {
    const [w, hh] = VIEWPORTS[vp];
    const p = await b.newPage({ viewport: { width: w, height: hh }, deviceScaleFactor: 1 });
    for (const id of ids) {
      const errs = [];
      const onC = m => { if (m.type() === 'error') errs.push(m.text()); };
      const onE = e => errs.push('PAGEERR ' + e.message);
      const onR = r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); };
      p.on('console', onC); p.on('pageerror', onE); p.on('response', onR);
      await p.goto('http://localhost:4173/#' + id); await p.waitForTimeout(1200);
      const n = await p.evaluate(() => window.__deeraEngine.lesson.scenes.length);
      const overflow = [];
      for (let i = 0; i < n; i++) {
        await p.evaluate(i => { const e = window.__deeraEngine; e.goto(i, 0); for (let s = 0; s < e.views[i].steps; s++) e.next(); }, i);
        await p.waitForTimeout(900);
        const o = await p.evaluate(() => {
          const st = document.querySelector('.stage'); const R = st.getBoundingClientRect(); const k = R.width / 1600;
          let worst = 0;
          for (const el of st.querySelectorAll('*')) {
            const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
            let r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
            // اقتطاع بحدود الأسلاف التي تقص المحتوى (overflow غير visible): ما يقع خارجها لا يظهر أصلًا
            let t = r.top, bo = r.bottom, l = r.left, ri = r.right;
            for (let a = el.parentElement; a && a !== st; a = a.parentElement) {
              const ov = getComputedStyle(a); if (ov.overflow === 'visible' && ov.overflowX === 'visible' && ov.overflowY === 'visible') continue;
              const q = a.getBoundingClientRect(); t = Math.max(t, q.top); bo = Math.min(bo, q.bottom); l = Math.max(l, q.left); ri = Math.min(ri, q.right);
            }
            if (bo <= t || ri <= l) continue; r = { top: t, bottom: bo, left: l, right: ri };
            const d = Math.max(R.top - r.top, r.bottom - R.bottom, R.left - r.left, r.right - R.right) / k;
            if (d > worst) worst = d;
          }
          return { worst: Math.round(worst), hscroll: document.documentElement.scrollWidth > innerWidth + 2, stageW: Math.round(R.width) };
        });
        if (o.worst > 12 || o.hscroll) overflow.push({ i, ...o });
        if (i === 0 && id === ids[0]) results.push({ vp, stageW: o.stageW });
      }
      p.off('console', onC); p.off('pageerror', onE); p.off('response', onR);
      results.push({ vp, id, scenes: n, errors: errs.slice(0, 5), overflow });
      process.stderr.write(`${vp} ${id} ${n} err=${errs.length} ovf=${overflow.length}\n`);
    }
    await p.close();
  }
  fs.writeFileSync(process.argv[4] || '/home/user/work/shots/qa/result.json', JSON.stringify(results, null, 1));
  await b.close();
})();
