/**
 * What the About section credits, and where each licence text lives.
 *
 * A text is a dynamic `?raw` import, so Vite gives each its own chunk and it is
 * fetched only when a player opens it; the entry chunk stays inside
 * `pnpm check-bundle`'s budget. The font texts ship beside the font files
 * (the OFL asks that its licence travel with them); lucide's is a copy of the
 * package's LICENSE, because node_modules is not a stable import path.
 */
export interface Credit {
  id: string
  name: string
  /** What it is used for, for the line under the name. */
  role: string
  /** The licence, by name. */
  licence: string
  loadText: () => Promise<string>
}

export const CREDITS: readonly Credit[] = [
  {
    id: 'fraunces',
    name: 'Fraunces',
    role: 'Headings',
    licence: 'SIL Open Font License 1.1',
    loadText: () => import('../assets/fonts/licences/fraunces-OFL.txt?raw').then((m) => m.default),
  },
  {
    id: 'inter',
    name: 'Inter',
    role: 'Interface text',
    licence: 'SIL Open Font License 1.1',
    loadText: () => import('../assets/fonts/licences/inter-OFL.txt?raw').then((m) => m.default),
  },
  {
    id: 'jetbrains-mono',
    name: 'JetBrains Mono',
    role: 'Paths, versions and addresses',
    licence: 'SIL Open Font License 1.1',
    loadText: () =>
      import('../assets/fonts/licences/jetbrains-mono-OFL.txt?raw').then((m) => m.default),
  },
  {
    id: 'lucide',
    name: 'Lucide',
    role: 'Icons',
    licence: 'ISC License',
    loadText: () => import('../assets/licences/lucide-ISC.txt?raw').then((m) => m.default),
  },
]

/**
 * The launcher's own notice: its copyright, licence and the absence of a
 * warranty. GPL-3.0 section 5(d) has a modified copy show these notices in its
 * interface only when the original does, so this row is what keeps the credit
 * on a fork's screens. `role` carries the copyright line here. The text is a
 * copy of the repository's LICENSE: the dev server serves nothing above
 * frontend/, and a test holds the two equal.
 */
export const LAUNCHER: Credit = {
  id: 'kapital-launcher',
  name: 'Kapital Launcher',
  role: 'Copyright 2026 Alessandro Gekeler',
  licence: 'GPL-3.0, no warranty',
  loadText: () =>
    import('../assets/licences/kapital-launcher-GPL-3.0.txt?raw').then((m) => m.default),
}

/** The launcher's repository: where its source is, which the GPL asks us to point to. */
export const LAUNCHER_SOURCE = 'https://github.com/kapital-mc/Kapital-Launcher'

/** Prism's repository: where its source is, which the GPL asks us to point to. */
export const PRISM_SOURCE = 'https://github.com/PrismLauncher/PrismLauncher'
