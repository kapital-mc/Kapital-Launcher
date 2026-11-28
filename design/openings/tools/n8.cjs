const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await p.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body>' + require('fs').readFileSync('opening-animations.html','utf8') + '</body></html>');
  await p.waitForTimeout(1500);
  const ids = process.argv[2].split(','), fr = JSON.parse(process.argv[3] || '[0.15,0.35,0.55,0.75,0.99]');
  for (const id of ids) {
    const tot = await p.evaluate((id) => { const s = document.getElementById('main-stage'); s.scrollIntoView(); render(s, byId[id], true); s._anims.forEach(a => a.pause()); return s._total; }, id);
    console.log(id, 'total', tot);
    for (const f of fr) {
      const t = Math.round(tot * f) - (f > 0.98 ? 300 : 0);
      await p.evaluate((t) => { document.getElementById('main-stage')._anims.forEach(a => { a.currentTime = t; }); }, t);
      await p.waitForTimeout(80);
      await (await p.$('#main-stage')).screenshot({ path: `n8-${id}-${f}.png` });
    }
  }
  console.log(JSON.stringify(errs)); await b.close();
})();
