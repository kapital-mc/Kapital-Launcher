import classicIcon from '../assets/app-icon/classic.png'
import defaultIcon from '../assets/app-icon/default.png'
import type { AppIcon, AppSettings, EngineInfo, InstanceReport, MapIn, Theme } from '../types'

/**
 * What the settings screen says about each field: the value detection
 * resolved when a field is empty, and a line under the field that explains
 * where that value came from. Pure, so the wording is tested once here and
 * the panel only renders it.
 */

/** The three themes in the order the control shows them. */
export const THEME_OPTIONS: readonly { value: Theme; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
]

/** Where the map opens, in the order the control shows them (issue 161). */
export const MAP_IN_OPTIONS: readonly { value: MapIn; label: string }[] = [
  { value: 'app', label: 'In the launcher' },
  { value: 'browser', label: 'In the browser' },
]

/** The launcher's own icon, in the order the control shows them (ADR-19). */
export const APP_ICON_OPTIONS: readonly { value: AppIcon; label: string; image: string }[] = [
  { value: 'default', label: 'Default', image: defaultIcon },
  { value: 'classic', label: 'Classic', image: classicIcon },
]

/**
 * The download slider's steps in MB/s, slowest first, with no limit (0) at the
 * right end (services.downloadLimitChoices). A MB is 10^6 bytes, so a step
 * times 8 is the line's Mbit/s.
 */
export const DOWNLOAD_LIMIT_STEPS: readonly number[] = [1, 2, 5, 10, 20, 30, 40, 50, 0]

/** The slider position of the stored cap; anything not a step is no limit, as in Go. */
export function downloadLimitIndex(s: Pick<AppSettings, 'downloadLimit'>): number {
  const i = DOWNLOAD_LIMIT_STEPS.indexOf(s.downloadLimit ?? 0)
  return i === -1 ? DOWNLOAD_LIMIT_STEPS.length - 1 : i
}

/** The cap in words, and the same in Mbit/s for its tooltip. */
export const downloadLimitLabel = (mb: number): string => (mb === 0 ? 'No limit' : `${mb} MB/s`)
export const downloadLimitTip = (mb: number): string | undefined =>
  mb === 0 ? undefined : `${mb * 8} Mbit/s`

/** `EngineInfo.source` as a phrase: how the Prism in use was found. */
export function sourceLabel(source: string): string {
  switch (source) {
    case 'settings':
      return 'from these settings'
    case 'path':
      return 'on the PATH'
    case 'standard-location':
      return 'at its standard install location'
    case 'flatpak':
      return 'as a Flatpak'
    case 'managed':
      return 'managed by Kapital Launcher'
    default:
      return 'by detection'
  }
}

/** What the executable field shows when it is empty. */
export function executablePlaceholder(engine: EngineInfo | null): string {
  if (engine === null) return 'Checking'
  if (!engine.found) return 'Not found'
  return engine.executable
}

/**
 * The line under the executable field, only when something needs saying (issue 188): Prism is still
 * being looked for, was not found, or runs from somewhere other than the path given. A Prism
 * that runs from the field's path, or from detection with the field empty, needs no line: the
 * field or its placeholder shows the path.
 */
export function executableHint(settings: AppSettings, engine: EngineInfo | null): string | null {
  const set = settings.prismExecutable.trim() !== ''
  if (engine === null) return 'Looking for Prism Launcher.'
  if (!engine.found) {
    return set
      ? 'Nothing runs at this path. Clear it to detect Prism again.'
      : 'Prism Launcher was not found. Pick its program, or get Prism from the Play bar.'
  }
  if (set && engine.source !== 'settings') {
    return `This path was not found, so Prism ${sourceLabel(engine.source)} is used instead.`
  }
  return null
}

/** What the data root field shows when it is empty. */
export function rootPlaceholder(instances: InstanceReport | null): string {
  return instances?.root || "Prism's own data folder"
}

/**
 * The line under the data root field, only when the field does not apply (issue 188): the managed
 * Prism keeps its data in its own folder.
 */
export function rootHint(engine: EngineInfo | null): string | null {
  return engine?.source === 'managed'
    ? 'The managed Prism keeps its data in its own folder. This setting applies to a Prism you install yourself.'
    : null
}

/** A packOverrides map with one chapter's entry set, or removed when the address is empty. */
export function withPackOverride(
  overrides: Record<string, string> | undefined,
  chapterId: string,
  address: string,
): Record<string, string> | undefined {
  const next = { ...overrides }
  if (address.trim() === '') delete next[chapterId]
  else next[chapterId] = address.trim()
  return Object.keys(next).length === 0 ? undefined : next
}
