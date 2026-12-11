// Screenshots of the launcher's screens in the browser engine given
// (webkit on a Mac runner), with Go's bound methods answered by fixed data.
// Usage: node shots.cjs <outDir> <url> [engine]
const pw = require('playwright')
const fs = require('fs')
const path = require('path')
const [, , out, url = 'http://localhost:5199/', engine = 'webkit'] = process.argv
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/launcher.json'), 'utf8'))
const whatsnew = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/whatsnew.json'), 'utf8'))
fs.mkdirSync(out, { recursive: true })

function stub({ manifest, whatsnew, o }) {
  const ids = manifest.chapters.map((c) => c.id)
  const obj = (f) => Object.fromEntries(ids.map((id) => [id, f(id)]))
  const ch = (id) => manifest.chapters.find((c) => c.id === id)
  const day = 86400e3
  const now = Date.now()
  const iso = (ms) => new Date(ms).toISOString()
  const settings = {
    theme: o.theme, prismExecutable: '', prismRoot: '', profileName: 'Sandro', playerName: 'Sandro',
    offline: false, offlineName: '', lastChapter: o.chapter || 'frangfurd', joinServers: ['frangfurd'],
    heroArt: 'static', staticArt: true, seenVersion: whatsnew.releases[0].version.replace(/^v/, ''),
    launcherCompact: !!o.compact, sidebarCompact: false, downloadLimit: o.limit || 0,
    openingBag: [], openingFull: [], openingLast: o.opening || 'current',
  }
  const contraptions = [
    { kind: 'toolgun', file: 'orbenator.excraft', name: 'Orbenator', bytes: 812345, modified: now - 2 * day, blocks: 4821, blockTypes: 63, subLevels: 3, size: [21, 14, 38], materials: [{ id: 'create:andesite_casing', count: 412 }, { id: 'minecraft:spruce_planks', count: 390 }, { id: 'create:propeller', count: 8 }], items: [], unread: false },
    { kind: 'toolgun', file: 'barco_azul.excraft', name: 'Barco Azul', bytes: 402111, modified: now - 6 * day, blocks: 2210, blockTypes: 41, subLevels: 1, size: [9, 11, 30], materials: [{ id: 'minecraft:blue_concrete', count: 640 }], items: [], unread: false },
    { kind: 'schematic', file: 'citadel_gate.nbt', name: 'Citadel gate', bytes: 98012, modified: now - 12 * day, blocks: 1503, blockTypes: 17, subLevels: 0, size: [15, 20, 6], materials: [{ id: 'minecraft:obsidian', count: 700 }], items: [], unread: false },
    { kind: 'schematic', file: 'maglev_station.nbt', name: 'Maglev station', bytes: 151337, modified: now - 20 * day, blocks: 6110, blockTypes: 28, subLevels: 0, size: [40, 12, 18], materials: [], items: [], unread: false },
  ]
  const storage = (id) => ({
    chapterId: id, totalBytes: 14.2e9, freeBytes: 182e9, partial: false, running: !!o.running,
    items: [
      { kind: 'terrain', name: 'dh', label: 'Distant Horizons terrain', bytes: 6.8e9, files: 12, lastModified: iso(now - day) },
      { kind: 'saves', name: 'Frangfurd', label: 'Frangfurd', bytes: 3.1e9, files: 4210, lastModified: iso(now - day) },
      { kind: 'saves', name: 'Test build', label: 'Test build', bytes: 0.42e9, files: 610, lastModified: iso(now - 9 * day) },
      { kind: 'replays', name: 'replay', label: 'Replays', bytes: 1.3e9, files: 14, lastModified: iso(now - 3 * day) },
      { kind: 'screenshots', name: 'screenshots', label: 'Screenshots', bytes: 0.61e9, files: 233, lastModified: iso(now - day) },
      { kind: 'serverMap', name: 'map', label: 'Server map', bytes: 0.22e9, files: 900, lastModified: iso(now - 2 * day) },
      { kind: 'logs', name: 'logs', label: 'Logs', bytes: 0.08e9, files: 40, lastModified: iso(now - day) },
      { kind: 'worldDownload', name: 'world.zip.part', label: 'Unfinished world download', bytes: 2.4e9, files: 1, lastModified: iso(now - day) },
      { kind: 'other', name: 'other', label: 'Everything else', bytes: 1.7e9, files: 3000, lastModified: iso(now - day) },
    ],
  })
  const impl = {
    GetManifest: () => manifest,
    GetAppVersion: () => '1.0.0-beta.7',
    GetEngine: () => ({ found: true, executable: '/Applications/Prism Launcher.app', version: '11.1.1', root: '/Users/sandro/Library/Application Support/PrismLauncher', source: 'managed' }),
    RefreshEngine: () => impl.GetEngine(),
    GetInstances: () => ({ root: '/x', dir: '/x/instances', present: obj((id) => id !== o.missing), packUrl: obj((id) => ch(id).pack.packwiz || ''), sizeBytes: obj(() => 14.2e9) }),
    GetPackStates: () => ids.map((id) => ({ chapterId: id, installed: id !== o.missing, checked: true, upToDate: !(o.behind && id === 'frangfurd'), version: o.behind && id === 'frangfurd' ? '1.0.18' : ch(id).pack.version || '1.0.17', mods: ch(id).pack.mods || 212 })),
    GetServerStatus: (id) => ({ chapterId: id, checked: true, online: true, players: 4, max: 20, version: '1.21.1', software: 'NeoForge', motd: '', latencyMs: 38, checkedAt: iso(now) }),
    GetGameStates: () => (o.running ? [{ chapterId: 'frangfurd', phase: 'running', since: iso(now - 600e3), startedAt: iso(now - 600e3) }] : []),
    GetSettings: () => settings,
    SaveSettings: (s) => { Object.assign(settings, s); return undefined },
    GetWhatsNew: () => ({ version: '1.0.0-beta.7', releases: o.whatsnew ? whatsnew.releases.slice(0, 1) : [] }),
    MarkWhatsNewSeen: () => true,
    GetUpdate: () => ({ current: '1.0.0-beta.7', latest: '1.0.0-beta.7', available: false, page: '', reason: '', installable: false, blocked: '' }),
    GetWindowChrome: () => ({ titlebarHeight: 52, controlsEnd: 78 }),
    GetPanoramas: () => [], GetWikiShots: () => [], GetWikiPages: () => [],
    GetWikiArtStats: () => ({ avgBytes: 300000, pools: {} }),
    GetPlayTime: () => [{ chapterId: 'frangfurd', totalSeconds: 312 * 3600 + 1440, lastLaunchMs: now - day }, { chapterId: 'lichdenstein', totalSeconds: 96 * 3600, lastLaunchMs: now - 40 * day }, { chapterId: 'luxemburg', totalSeconds: 41 * 3600 + 600, lastLaunchMs: now - 90 * day }],
    GetCachedPlayerProfile: () => ({ name: 'Sandro', uuid: '0f3c7a8e-1b2c-4d5e-8f90-1a2b3c4d5e6f', faceSrc: '', status: 'ok' }),
    GetPlayerProfile: () => impl.GetCachedPlayerProfile(),
    GetChapterSettings: (id) => ({ chapterId: id, settings: { maxMemoryMb: o.lowRam ? 3072 : 8192, jvm: '', jvmArgs: [] }, machineMemoryMb: 32768, prismDefaultMb: 4096, packMemoryMb: (ch(id).pack.memoryGb || 6) * 1024, packMinMemoryMb: (ch(id).pack.memoryMinGb || 0) * 1024, presets: ['zgc'], running: !!o.running }),
    GetChapterStorage: storage,
    GetChapterMods: (id) => ({ chapterId: id, running: !!o.running, mods: [], toggles: (ch(id).pack.toggles || []).map((t) => ({ ...t, blocked: false, jars: [t.jarPrefix + '.jar'], disabled: false })), addons: (ch(id).pack.addons || []).map((a) => ({ id: a.id, name: a.name, description: a.description, enabled: false, jars: [] })) }),
    GetGameSettings: (id) => ({ chapterId: id, running: !!o.running, items: [
      { id: 'keys', name: 'Key bindings', files: ['options.txt'], keys: 84 },
      { id: 'video', name: 'Video settings', files: ['options.txt'], keys: 31 },
      { id: 'shaders', name: 'Shaders', files: ['config/iris.properties'], keys: 6 },
      { id: 'dh', name: 'Distant Horizons', files: ['config/DistantHorizons.toml'], keys: 120 },
    ] }),
    GetDHSnapshot: (id) => ({ chapterId: id, available: id === 'frangfurd', reason: '', createdAt: iso(now - 3 * day), sizeBytes: 7.4e9, dimensions: 1, serverDhVersion: '3.3.3', clientDhVersion: '3.3.3', existingBytes: 6.8e9, partialBytes: 0, running: !!o.running, downloading: false }),
    GetWorld: (id) => { const w = ch(id).pack.world; return { chapterId: id, available: !!w, reason: w ? '' : 'none', saveName: ch(id).name, sizeBytes: w ? w.bytes : 0, exists: id === 'luxemburg', partialBytes: 0, running: false, downloading: false } },
    DownloadWorld: (id) => new Promise(() => {}),
    ListContraptions: () => contraptions,
    GetTailscale: () => ({ state: 'running', version: '1.90.6', canInstall: true, signingIn: false, connected: [] }),
    GetTailscaleRelease: () => ({ version: '1.90.6', file: '', url: '', size: 0, digest: '' }),
    GetPrismRelease: () => ({ version: '11.1.1', asset: '', url: '', size: 0, digest: '', page: '', installed: '11.1.1', updateAvailable: false }),
    GetChangelogs: () => ids.map((id) => ({ chapterId: id, checked: true, entries: [] })),
    GetRunLogs: () => [], GetPreviewSituations: () => [],
    CheckChapterMap: () => ({ url: '', reachable: false, reason: 'offline' }),
    NextOpening: () => o.opening || 'current',
  }
  const handlers = {}
  window.__emit = (name, data) => (handlers[name] || []).forEach((cb) => cb(data))
  window.__missing = new Set()
  window.go = { main: { App: new Proxy({}, { get: (_, k) => (...a) => {
    if (k in impl) { try { return Promise.resolve(impl[k](...a)) } catch (e) { return Promise.reject(String(e)) } }
    window.__missing.add(String(k)); return Promise.reject('no preview value for ' + String(k))
  } }) } }
  window.runtime = new Proxy({}, { get: (_, k) => {
    if (k === 'EventsOnMultiple') return (n, cb) => { (handlers[n] ||= []).push(cb); return () => {} }
    if (k === 'Environment') return () => Promise.resolve({ platform: 'darwin', arch: 'arm64', buildType: 'production' })
    if (k === 'WindowIsFullscreen' || k === 'WindowIsMaximised') return () => Promise.resolve(false)
    return () => Promise.resolve(undefined)
  } })
}

let browser
async function page(o, w = 1280, h = 800) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, colorScheme: o.theme || 'dark' })
  const p = await ctx.newPage()
  p.on('pageerror', (e) => console.log('pageerror', e.message))
  await p.addInitScript(stub, { manifest, whatsnew, o: { theme: 'dark', ...o } })
  await p.goto(url)
  await p.waitForTimeout(o.wait ?? 4500) // past the opening
  return p
}
const shot = async (p, name) => {
  await p.waitForTimeout(700)
  await p.screenshot({ path: path.join(out, name + '.png') })
  console.log('shot', name)
}
const click = async (p, sel) => { await p.locator(sel).first().click({ timeout: 5000 }); await p.waitForTimeout(900) }
async function step(name, fn) {
  try { await fn() } catch (e) { console.log('FAILED', name, e.message.split('\n')[0]) }
}

;(async () => {
  browser = await pw[engine].launch()
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null
  const want = (n) => !only || only.includes(n)

  if (want('home')) await step('home', async () => {
    const p = await page({ behind: true })
    await shot(p, '01-home-frangfurd-update-chip')
    console.log('missing:', await p.evaluate(() => [...window.__missing].join(',')))
    await p.context().close()
  })
  if (want('whatsnew')) await step('whatsnew', async () => {
    const p = await page({ whatsnew: true })
    await shot(p, '00-whats-new')
    await p.context().close()
  })
  if (want('light')) await step('light', async () => {
    const p = await page({ theme: 'light', behind: true })
    await shot(p, '02-home-light')
    await p.context().close()
  })
  if (want('install')) await step('install', async () => {
    const p = await page({ missing: 'lichdenstein', chapter: 'lichdenstein' })
    await shot(p, '03-home-not-installed')
    await p.context().close()
  })
  if (want('compact')) await step('compact', async () => {
    const p = await page({ compact: true }, 960, 420)
    await shot(p, '04-compact')
    await p.context().close()
  })
  if (want('downloads')) await step('downloads', async () => {
    const p = await page({})
    await p.evaluate(() => {
      window.__emit('world:download', { chapterId: 'luxemburg', phase: 'downloading', received: 6.2e9, total: 17.5e9 })
      window.__emit('world:download', { chapterId: 'lichdenstein', phase: 'queued', received: 0, total: 9.4e9 })
      window.__emit('dh:download', { chapterId: 'frangfurd', phase: 'done', received: 7.4e9, total: 7.4e9 })
    })
    await shot(p, '05-downloads-queue')
    await p.context().close()
  })
  if (want('settings')) await step('settings', async () => {
    const p = await page({ lowRam: true })
    await click(p, '[aria-label="Frangfurd settings"]')
    await shot(p, '06-chapter-settings-top')
    for (let i = 1; i <= 6; i++) {
      await p.mouse.move(800, 500)
      await p.mouse.wheel(0, 650)
      await p.waitForTimeout(500)
      await shot(p, `06-chapter-settings-${i}`)
    }
    await p.context().close()
  })
  if (want('world')) await step('world', async () => {
    const p = await page({ chapter: 'luxemburg' })
    await click(p, '[aria-label="Luxemburg settings"]')
    await click(p, 'nav >> text=Server').catch(() => {})
    await shot(p, '06b-luxemburg-world-card')
    await p.evaluate(() => window.__emit('world:download', { chapterId: 'luxemburg', phase: 'downloading', received: 6.2e9, total: 17.5e9 }))
    await shot(p, '06c-luxemburg-world-downloading')
    await p.context().close()
  })
  if (want('running')) await step('running', async () => {
    const p = await page({ running: true })
    await click(p, '[aria-label="Frangfurd settings"]')
    await shot(p, '07-chapter-settings-game-running')
    await p.context().close()
  })
  if (want('contraptions')) await step('contraptions', async () => {
    const p = await page({})
    await click(p, '[aria-label="More for Frangfurd"]')
    await shot(p, '08-hero-tools-menu')
    await click(p, '[aria-label="Contraptions of Frangfurd"]')
    await shot(p, '09-contraptions')
    await p.locator('text=Orbenator').first().click({ timeout: 3000 }).catch(() => {})
    await shot(p, '10-contraption-open')
    await p.context().close()
  })
  if (want('account')) await step('account', async () => {
    const p = await page({})
    await click(p, '[aria-label^="Account"]')
    await shot(p, '11-account')
    await click(p, 'nav >> text=Play time').catch(() => {})
    await shot(p, '11-account-play-time')
    await p.context().close()
  })
  if (want('appsettings')) await step('appsettings', async () => {
    const p = await page({ limit: 5 })
    await click(p, '[aria-label="Settings"]')
    await shot(p, '12-settings-top')
    for (let i = 1; i <= 3; i++) {
      await p.mouse.move(800, 500)
      await p.mouse.wheel(0, 650)
      await p.waitForTimeout(500)
      await shot(p, `12-settings-${i}`)
    }
    await p.context().close()
  })
  if (want('openings')) {
    const ids = (process.env.OPENINGS || '').split(',').filter(Boolean)
    for (const id of ids) await step('opening ' + id, async () => {
      const p = await page({ opening: id, wait: 0 })
      const t0 = Date.now()
      for (const at of [500, 1200, 2000, 3000]) {
        await p.waitForTimeout(Math.max(0, at - (Date.now() - t0)))
        await p.screenshot({ path: path.join(out, `op-${id}-${at}.png`) })
      }
      console.log('opening', id)
      await p.context().close()
    })
  }
  await browser.close()
})()
