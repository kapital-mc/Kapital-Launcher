const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body>' + require('fs').readFileSync(process.argv[2] || 'opening-animations.html','utf8') + '</body></html>');
  await p.waitForTimeout(2500);
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Performance.enable');
  await cdp.send('LayerTree.enable');
  let layers = 0; cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) layers = e.layers.length; });
  await p.evaluate(() => document.getElementById('main-stage').scrollIntoView());
  await p.waitForTimeout(800);
  const page = await p.evaluate(() => ({ nodes: document.getElementsByTagName('*').length, anims: document.getAnimations().length }));
  console.log('page', JSON.stringify(page), 'layers', layers);
  const ids = await p.evaluate(() => VARIANTS.map(v => v.id));
  const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  for (const id of (process.argv[3] ? process.argv[3].split(',') : ids)) {
    const m0 = await met();
    const r = await p.evaluate((id) => new Promise((res) => {
      const s = document.getElementById('main-stage');
      const t0 = performance.now(); render(s, byId[id], true);
      const build = performance.now() - t0;
      const nodes = s.getElementsByTagName('*').length, anims = s._anims.length;
      const fr = []; let last = performance.now();
      const tick = (t) => { fr.push(t - last); last = t; if (t - t0 < s._total) requestAnimationFrame(tick); else res({ build, nodes, anims, fr }); };
      requestAnimationFrame(tick);
    }), id);
    const m1 = await met();
    const f = r.fr.slice(1).sort((a, b) => a - b);
    const pct = (q) => f[Math.floor(q * (f.length - 1))].toFixed(1);
    const long = f.filter(x => x > 25).length;
    console.log(id.padEnd(10), 'build', r.build.toFixed(0) + 'ms', 'nodes', r.nodes, 'anims', r.anims, 'frames', f.length, 'p50', pct(.5), 'p95', pct(.95), 'max', f[f.length - 1].toFixed(0), '>25ms', long,
      'script', ((m1.ScriptDuration - m0.ScriptDuration) * 1000).toFixed(0), 'style', ((m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000).toFixed(0), 'layout', ((m1.LayoutDuration - m0.LayoutDuration) * 1000).toFixed(0), 'layers', layers);
  }
  console.log(JSON.stringify(errs)); await b.close();
})();
