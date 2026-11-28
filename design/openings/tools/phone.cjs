const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
  await p.setContent('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body>' + require('fs').readFileSync('opening-animations.html','utf8') + '</body></html>');
  await p.waitForTimeout(1200);
  const tot = await p.evaluate(() => { const s = document.getElementById('main-stage'); s.scrollIntoView(); render(s, byId['castle'], true); s._anims.forEach(a => a.pause()); return s._total; });
  await p.evaluate((t) => { document.getElementById('main-stage')._anims.forEach(a => { a.currentTime = t; }); }, Math.round(tot * 0.75));
  await p.waitForTimeout(100);
  await (await p.$('#main-stage')).screenshot({ path: 'phone-castle.png' });
  await b.close();
})();
