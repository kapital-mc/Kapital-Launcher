#!/usr/bin/env node
//
// The launcher's JavaScript gzip budget. A launcher opens, shows three chapters
// and a Play button; nothing about that needs a large bundle, and the budget is
// what keeps a future dependency from quietly changing that. A ratchet: lower
// it as the bundle shrinks, raise it only with a reason written beside the
// number.
//
// The loading card's page (#97) is a second entry that shares React with the
// launcher, so the build splits the shared code into a chunk of its own and
// the launcher's entry chunk alone is small. What the launcher loads is its
// entry, index.html's script, and the chunks that page preloads: that stream,
// gzipped as one the way the single entry chunk was, is what is measured. The
// card's own entry (splash-*.js) is not part of it.
//
// Run with: pnpm check-bundle
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import path from 'node:path'
import { ensureFreshDist } from './lib/dist-freshness.mjs'

// 91 since the corner notices (2026-10-03): the launcher's errors left the
// action bar for a component of their own, always loaded, which is 0.4 KB
// gzipped. Measured 90.3 KB that day, from 89.9 KB before it.
// 92 since the slideshow (2026-10-03, #142): the chapter's picture and wiki post
// cycle together, which every chapter view shows from the first paint (Drift,
// the slide pairing, the rotation). Measured 91.2 KB.
// 88 since the design pass (2026-10-04): the settings pages, the chapter's
// settings and the run report load on demand, so the launcher's first paint
// no longer carries them. Measured 87.4 KB.
// 88.1 since the page layer (2026-10-04): a page now slides over the chapter
// card inside the stage, so the layer that animates it, keeps focus and leaves
// the card inert (PageLayer, usePages) is in the launcher's own code and not in
// the lazy page chunks. The pages' own code, the page frame and the reveal
// stay in those chunks, and the three chapter pages now load as one. Measured
// 88.04 KB, from 87.8 KB before it.
// 88.3 since the mod switches (2026-10-04, issue 156): the bundled manifest,
// which the first paint embeds, names the mods a player may switch off for
// Frangfurd and Lichdenstein; the switches' own code loads with the chapter's
// settings. Measured 88.2 KB, from 88.04 KB before it.
// 88.6 since the hero waits for its pictures (2026-10-04): the bundled titles,
// icons and chapter pictures are decoded at startup, and a new backdrop drifts
// in only once it has decoded (lib/useLoadedImage). Both run from the first
// paint, so they cannot load on demand. Measured 88.5 KB alone, 88.6 KB with the
// wiki pictures setting beside it, from 88.2 KB before them.
// 89.2 since the account page (2026-10-05, issue 192): the sidebar's account
// tile is a button with a pressed state, and the page layer opens a second page
// of the launcher's own beside the settings, from the bottom, both from the
// first paint. The page itself loads on demand. Measured 89.1 KB, from 88.6 KB
// before it.
// 89.3 since Play offline and the Iris switch (2026-10-05, issues 192 and 156's
// follow-up): the sidebar's tile says Offline from the first paint, the settings
// carry the offline pair, and the mod store knows which switches are locked.
// Measured just over 89.2 KB, from 89.1 KB before them.
// 89.8 since the hero panorama (2026-10-05, issue 195): the hero's choice of picture
// (lib/heroArt), the panoramas the chapter store reads and the cube's lazy import
// run from the first paint. The cube itself loads only when the panorama is chosen.
// Measured 89.7 KB, from 89.3 KB before it.
// 90.1 since the panorama decodes before it draws (2026-10-05): the hero decodes a
// panorama's faces in the background and says it is loading meanwhile, so a chapter
// switch never waits on them (lib/panorama, the spinner glyph). Both run from the
// first paint. Measured 90.0 KB, from 89.7 KB before it.
// 90.4 since Reinstall (2026-10-11, issue 244): the action bar tells an instance the
// launcher did not set up from its own and offers Reinstall in Play's place, the
// engine store has the write behind it, and the corner says where the old instance
// went, with Open in Prism to it. All are the first paint's. Measured 90.34 KB, from
// 90.07 KB before it.
// 90.5 since the update notice (2026-10-14, ADR-9 amendment): the check and its
// popup load in a chunk of their own after the first paint, and what stays in the
// entry is the lazy import, its Suspense and the new binding with its model.
// Measured 90.45 KB, from 90.34 KB before it.
// 91.1 since the expandable columns (2026-10-17): each column under the actions
// opens a popup from the expand icon that shows on hover, and the wiki export
// carries a page's facts. The popups and their grow animation load in a chunk of
// their own; what stays in the entry is the column frame, the icon, the fact
// list's two-column layout, the lazy imports and the facts' model. Measured
// 91.04 KB, from 90.45 KB before it.
// 91.3 the same day: the dialog centres on the chapter card, closes from an X in
// its corner, and the popups' chunk is fetched on hover and shortly after the
// card shows. Measured 91.21 KB.
// 92.1 the same day: a column's popup opens on the click itself, so the dialog
// and the fade its body comes in with (Reveal) are the first paint's; only the
// bodies load on demand. Before, the whole popup waited for its chunk. Measured
// 92.06 KB locally and just over 92.1 KB on CI's runner, so 92.2.
// 92.4 the same day: a Play Prism ignores over the profile name ends in a popup of
// its own chunk, and the account tile shows the name the game reported for Prism's
// default account, read again once a game runs. What stays in the entry is the lazy
// import, the read, the name's fallback and the new reason. Measured 92.3 KB.
// 93 since the compact sidebar (2026-10-19): the header's sidebar button, its two
// glyphs, the folds that close the account tile to a square and the saved choice
// are all on screen from the first paint. Measured 92.85 KB, from 92.3 KB before it.
// 93.5 the same day: the header's tools (Settings, Open Prism, the wiki and the update
// button) are drawn from the first paint, so the update store, which only the lazy popup
// read before, is in the entry now, with the wiki's binding and two glyphs. The popup
// itself still loads after the first paint. Measured 93.4 KB.
// 93.7 with main's Tailscale work merged in: the sidebar's lazy Downloads section and
// its Suspense, and the compact flag passed to it. The section itself still loads
// after the first paint. Measured 93.52 KB.
// 94 the same day: the account tile shows the skin's face from Go's cache, so the player
// store, which only the lazy account page read before, is in the entry with its new
// binding and the tile's picture. Measured 93.86 KB.
// 94.2 since Cancel in the downloads section and the popup previews (2026-10-19): the
// engine store cancels Prism's download and holds a preview's request for the Get Prism
// popup, which the action bar takes from the first paint, and the bindings gain the two
// cancels. The section and the popups still load after the first paint. Measured 94.01 KB.
// 95.1 the same day: every card and popup follows its content's height and fades in what is
// added (ui/Smooth, lib/smoothResize), which the action bar's popups and the sidebar's
// downloads section draw with, so it is in the entry; the column popups' rise and the
// downloads section's spinner came with it. Measured 94.9 KB.
// 95.2 the same day: a field that grew out of a button shrinks back into it (`morphTo`), and
// a card follows only a morph's size animation, not a colour fading on the same element.
// Measured 95.11 KB.
// 95.4 the same day: a column's popup lifts the column itself out, carrying a copy of its
// content (Dialog's `lifting`, the lift keyframes in the entry's CSS). Measured 95.27 KB.
// 95.9 on 2026-10-19: the launch intro's cover and its animation are in the entry, since they
// are the first paint; the traced wordmark's lines load in a chunk of their own behind the
// cover. Measured 95.8 KB.
// 96.0 on 2026-10-20: the busy mark is drawn by ui/Spinner, an arc run round by its dash
// offset (and its keyframes in the entry's CSS) instead of a rotated icon, which wobbled in
// WebKit; the downloads section and the hero both show it. Measured 95.96 KB.
// 96.5 the same day: every Scrollable glides on the wheel (lib/smoothWheel), and the main
// view is one, so it is in the entry. Loading it later split smoothResize into a chunk of its
// own and saved nothing. Measured 96.43 KB.
// 96.6 on 2026-10-21: the storage section's three bound methods (GetChapterStorage,
// ClearChapterStorage, OpenStorageFolder) are in the generated App.js, one module in the shared
// chunk, though the section itself loads on demand. Measured 96.52 KB, from 96.48 KB on main.
// 98 on 2026-10-23 (ADR-15): the compact launcher's switch is in the first paint, since a
// window shrunk past the floor calls for compact at any time: the size rule, the sidebar
// button's menu, and the layout that holds both launchers and starts the morph. The panels
// and the morph's own code load on demand. Measured 97.9 KB, from 96.5 KB on main.
// 98.2 the same day: the chapter store moves every chapter's slide together in compact, a
// rule of the store, which is in the first paint. Measured 98.1 KB.
// 98.3 the same day: main's chapter settings tell their page when it has slid in
// (lib/pageSettled, in PageLayer), added on top of the compact launcher. Measured 98.22 KB.
// 98.2 on 2026-10-25: that signal is gone again; the layer keeps only the mark the compact
// panels read. Measured 98.1 KB.
// 98.3 on 2026-10-25: Camera Tools, the first add-on (ADR-2's twenty-second amendment). The
// bundled manifest carries its name, line and pack URL, and SetAddonEnabled is one more
// export of the generated App.js; the section that shows it loads on demand. Measured
// 98.23 KB.
// 98.4 on 2026-11-11: the chip beside Play that names the pack version the next Play brings
// when the installed pack is behind its source. It is part of the action bar, which the first
// paint shows. Measured 98.38 KB, from 98.28 KB on main.
// 98.5 the same day: the hero's mod count comes from the pack source, with the manifest's as
// the fallback (lib/packState's packMods, ADR-4's 2026-11-10 amendment). Measured 98.42 KB.
// 98.6 on 2026-11-18 (#359, #360, #317): install, reinstall and uninstall read the pack
// states again after Go answers and the instances again after Go refuses, and the update
// store's listener checks for a bridge. All three are in the first paint. Measured 98.501 KB.
// 98.9 on 2026-11-25: a chapter's Contraptions page. Its six bindings sit
// in the shared App module, and the chapter tools carry its button through the hero and the
// compact panel. The page and its store load on demand. Measured 98.804 KB, from 98.537 KB.
// 99.3 the same day: the author asked for the map and the contraptions behind one ⋯ menu in the
// chapter tools; the menu is now one component the header's sidebar button shares. Measured
// 99.206 KB.
// 99.4 since kapital.click (2026-11-28, issue 385): the bundled manifest, which the first paint
// embeds, names Frangfurd's longer terrain and Tailscale hosts and the Tailscale address's former
// one. Measured 99.303 KB, from 99.284 KB before it.
// 99.6 with the world downloads (2026-11-28, issue 387): the bundled manifest names Luxemburg's
// and Lichdenstein's world zips, each with a SHA-256 that gzip cannot shrink. Measured 99.557 KB,
// from 99.303 KB before it.
// 99.7 with the frontend group's update of 2026-11-29 (PR 396): lucide-react 1.80 and zustand 5.1
// ship in the bundle, and vite 8.3.8 builds it. Measured 99.693 KB, from 99.546 KB on main.
// 99.8 since the ZGC preset's Java note became a tooltip on its card (2026-11-30, PR 427, Sandro
// chose it): with ChoiceCards importing Tooltip, the build puts Tooltip in a chunk of its own
// beside the entry instead of inside it, and the chunk's seam costs more than its few bytes.
// Measured 99.701 KB, from 99.570 KB on main.
// 99.9 with the staged openings (2026-12-05, PR 432, Sandro chose it): the entry names nine more
// opening ids for Go's rotation and the openings' lazy chunks, whose hashes move the stream a few
// bytes either side of 99.8 between builds (CI over, local 99.778 KB). The openings load on demand.
// 100 with the memory minimum (2026-12-05): the bundled manifest names Frangfurd's 4 GB floor,
// which the chapter's memory setting marks with a skull. Measured 99.908 KB, from 99.896 KB on
// main. The skull and its tooltip load with the chapter page.
const BUDGET_KB = 100

const DIST_ASSETS = await ensureFreshDist()
const DIST = path.dirname(DIST_ASSETS)
const html = await readFile(path.join(DIST, 'index.html'), 'utf8')

// The entry script first, then each chunk the page preloads, as Vite writes them.
const entry = /<script[^>]*type="module"[^>]*src="\/assets\/(index-[^"]+\.js)"/.exec(html)?.[1]
if (!entry) {
  console.error('check-bundle: index.html has no entry script (assets/index-*.js)')
  process.exit(1)
}
const shared = [
  ...html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="\/assets\/([^"]+\.js)"/g),
].map((m) => m[1])
const files = [entry, ...shared]
const stream = Buffer.concat(
  await Promise.all(files.map((f) => readFile(path.join(DIST_ASSETS, f)))),
)
const kb = gzipSync(stream).length / 1024
const verdict = kb <= BUDGET_KB ? 'ok' : 'OVER BUDGET'
console.log(
  `check-bundle: ${files.join(' + ')} ${kb.toFixed(1)} KB gzip (budget ${BUDGET_KB} KB) ${verdict}`,
)
if (kb > BUDGET_KB) process.exit(1)
