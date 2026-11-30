const { chromium } = require('playwright');
(async () => {
  const [,, lesson, outDir, w, hh, only] = process.argv;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +(w||1600), height: +(hh||1000) }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('requestfailed', r => errs.push('FAIL ' + r.url()));
  p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  if (lesson === 'home') { await p.goto('http://localhost:4173/'); await p.waitForTimeout(1200); await p.click('.hm-unit'); await p.waitForTimeout(600); await p.click('.hm-lesson'); await p.waitForTimeout(500); await p.screenshot({ path: `${outDir}/home-${w}.png` }); console.log(JSON.stringify(errs)); await b.close(); return; }
  await p.goto('http://localhost:4173/#' + lesson);
  await p.waitForTimeout(1500);
  const n = await p.evaluate(() => window.__deeraEngine.lesson.scenes.length);
  const list = only ? only.split(',').map(Number) : [...Array(n).keys()];
  for (const i of list) {
    const steps = await p.evaluate(i => { const e = window.__deeraEngine; e.goto(i, 0); return e.views[i].steps; }, i);
    await p.waitForTimeout(400);
    for (let s = 1; s <= steps; s++) { await p.evaluate(() => window.__deeraEngine.next()); await p.waitForTimeout(250); }
    await p.waitForTimeout(1300);
    await p.screenshot({ path: `${outDir}/${lesson}-${String(i).padStart(2,'0')}.png` });
  }
  console.log('scenes', n, 'errors:', JSON.stringify(errs.slice(0, 20)));
  await b.close();
})();
