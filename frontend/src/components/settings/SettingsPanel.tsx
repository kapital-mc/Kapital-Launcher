import { Suspense, lazy, useEffect, useEffectEvent, useRef, useState } from 'react'
import type { AppSettings, Chapter } from '../../types'
import type { ChapterPageSpec } from '../../lib/usePages'
import { useArtStatsStore } from '../../stores/useArtStatsStore'
import { useChapterStore } from '../../stores/useChapterStore'
import { useEngineStore } from '../../stores/useEngineStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { errMsg, hasWailsBridge } from '../../lib/ipc'
import {
  APP_ICON_OPTIONS,
  DOWNLOAD_LIMIT_STEPS,
  MAP_IN_OPTIONS,
  THEME_OPTIONS,
  downloadLimitIndex,
  downloadLimitLabel,
  downloadLimitTip,
  executableHint,
  executablePlaceholder,
  rootHint,
  rootPlaceholder,
  withPackOverride,
} from '../../lib/settingsView'
import {
  WIKI_PICTURES_OPTIONS,
  choiceOf,
  numberOf,
  picturesHint,
  picturesOf,
} from '../../lib/wikiArt'
import { HERO_ART_OPTIONS, heroArtHint, heroArtOf } from '../../lib/heroArt'
import { Code, Download, FolderOpen, Palette, Triangle } from '../../lib/icons'
import { ChoosePrismExecutable, ChoosePrismRoot } from '../../../wailsjs/go/main/App'
import { AboutSection } from './AboutSection'
import { Button } from '../ui/Button'
import { Icon } from '../ui/Icon'
import { Page } from '../ui/Page'
import { RangeField } from '../ui/RangeField'
import { SubSection } from '../ui/Section'
import { Segmented } from '../ui/Segmented'
import { SettingsCard, SettingsSection } from '../ui/SettingsLayout'
import { TextField } from '../ui/TextField'
import { Toggle } from '../ui/Toggle'
import { SupportSection } from './SupportSection'

// The previews and the openings are a developer's tools, so each section loads when the
// settings screen shows it and stays out of the launcher's bundle budget
// (scripts/check-bundle-size.mjs), as the pack source section does.
const PreviewSection = lazy(() =>
  import('./PreviewSection').then((m) => ({ default: m.PreviewSection })),
)
const OpeningsSection = lazy(() =>
  import('./OpeningsSection').then((m) => ({ default: m.OpeningsSection })),
)

interface Props {
  onClose: () => void
  /** Brings a chapter up on its main view, closing every page over it. */
  /** Brings a chapter up, with one of its own pages when a preview's screen is there. */
  onShowChapter: (chapterId: string, page?: ChapterPageSpec['kind']) => void
}

/** A field name, for filing its error; the pack fields are keyed by chapter. */
type Field = keyof AppSettings | `pack:${string}`

/** What each section needs of the screen: the settings, a save and the errors it filed. */
interface SectionProps {
  settings: AppSettings
  errors: Partial<Record<Field, string>>
  save: (field: Field, patch: Partial<AppSettings>) => Promise<void>
}

/**
 * The settings screen (#5). It takes the chapter card's place while open, in
 * the same frame; the sidebar stays. Each field saves the moment it is
 * committed: a theme on click, a path or the profile on Enter, blur or a
 * Browse pick. A rejection from Go shows under that field, and the store has
 * already put the old value back.
 *
 * An empty path field shows what detection resolved, so "empty means default"
 * is something the player can see. Browse asks Go for a native picker and
 * commits the pick through the same save as typing, so every path is validated
 * once, in Go, whichever way it arrived.
 */
export function SettingsPanel({ onClose, onShowChapter }: Props) {
  const settings = useSettingsStore((s) => s.settings)
  const update = useSettingsStore((s) => s.update)
  const loadEngine = useEngineStore((s) => s.load)
  const chapters = useChapterStore((s) => s.manifest.chapters)
  const loadWikiShots = useChapterStore((s) => s.loadWikiShots)
  const loadArtStats = useArtStatsStore((s) => s.load)
  // The page reveals once Go has said what the settings are.
  const loaded = useSettingsStore((s) => s.loaded)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})

  // One save per committed field. Go re-detects Prism when the executable or
  // the root changed (App.SaveSettings), so those two re-read the engine and
  // the instances afterwards; the rest change nothing Go holds in memory.
  const save = async (field: Field, patch: Partial<AppSettings>) => {
    try {
      await update(patch)
      setErrors(({ [field]: _cleared, ...rest }) => rest)
      if (field === 'prismExecutable' || field === 'prismRoot') await loadEngine()
      // A new number draws again at once (issue 172): read the set, then what it weighs.
      if (field === 'wikiPictures') {
        await loadWikiShots()
        await loadArtStats()
      }
    } catch (e) {
      setErrors((prev) => ({ ...prev, [field]: errMsg(e) }))
    }
  }
  const fail = (field: Field, e: unknown) => setErrors((prev) => ({ ...prev, [field]: errMsg(e) }))
  const common = { settings, errors, save }

  return (
    <Page
      label="Settings"
      eyebrow="Launcher"
      title="Settings"
      onBack={onClose}
      ready={loaded}
      settings
    >
      <PrismSection {...common} onError={fail} />
      <AppearanceSection {...common} />
      <DownloadsSection {...common} />
      <SupportSection />
      <AboutSection />
      {/* Most players never open it, so it is last (issue 188). */}
      <DeveloperSection {...common} chapters={chapters} onShowChapter={onShowChapter} />
    </Page>
  )
}

function PrismSection({
  settings,
  errors,
  save,
  onError,
}: SectionProps & { onError: (field: Field, e: unknown) => void }) {
  const engine = useEngineStore((s) => s.engine)
  const instances = useEngineStore((s) => s.instances)

  // A native picker needs a window; the browser-only preview has none to
  // show, so Browse does nothing there. A cancelled dialog returns "".
  const browse = async (field: 'prismExecutable' | 'prismRoot', pick: () => Promise<string>) => {
    if (!hasWailsBridge()) return
    let picked: string
    try {
      picked = await pick()
    } catch (e) {
      onError(field, e)
      return
    }
    if (picked) await save(field, { [field]: picked })
  }

  return (
    <SettingsSection title="Prism Launcher" icon={Triangle}>
      <SettingsCard>
        <TextField
          label="Prism program"
          value={settings.prismExecutable}
          placeholder={executablePlaceholder(engine)}
          hint={executableHint(settings, engine)}
          error={errors.prismExecutable}
          mono
          onCommit={(v) => void save('prismExecutable', { prismExecutable: v })}
          trailing={
            <BrowseButton onClick={() => void browse('prismExecutable', ChoosePrismExecutable)} />
          }
        />
        <TextField
          label="Prism data folder"
          value={settings.prismRoot}
          placeholder={rootPlaceholder(instances)}
          hint={rootHint(engine)}
          error={errors.prismRoot}
          mono
          onCommit={(v) => void save('prismRoot', { prismRoot: v })}
          trailing={<BrowseButton onClick={() => void browse('prismRoot', ChoosePrismRoot)} />}
        />
      </SettingsCard>
    </SettingsSection>
  )
}

function AppearanceSection({ settings, errors, save }: SectionProps) {
  const chapters = useChapterStore((s) => s.manifest.chapters)
  const artStats = useArtStatsStore((s) => s.stats)
  const loadArtStats = useArtStatsStore((s) => s.load)
  const count = picturesOf(settings)
  const heroArt = heroArtOf(settings)
  // The estimate wants the pools and the cache's average, which Go has once the
  // wiki's export is read.
  useEffect(() => {
    void loadArtStats()
  }, [loadArtStats])
  return (
    <SettingsSection title="Appearance" icon={Palette}>
      <SettingsCard>
        <Segmented
          inline
          label="Theme"
          value={settings.theme}
          options={THEME_OPTIONS}
          error={errors.theme}
          onChange={(theme) => void save('theme', { theme })}
        />
        <Segmented
          inline
          label="App icon"
          value={settings.appIcon === 'classic' ? 'classic' : 'default'}
          options={APP_ICON_OPTIONS}
          error={errors.appIcon}
          onChange={(appIcon) => void save('appIcon', { appIcon })}
        />
        <Segmented
          inline
          label="Hero picture"
          value={heroArt}
          options={HERO_ART_OPTIONS}
          hint={heroArtHint(heroArt)}
          error={errors.heroArt}
          onChange={(heroArt) => void save('heroArt', { heroArt })}
        />
        {/* Only the slideshow has pictures to count: with the other two the control stays in
            its place, greyed out, so the rows do not move as the choice changes. What the
            choice weighs on disk is not something the label can say. */}
        <Segmented
          inline
          label="Pictures per chapter"
          value={choiceOf(count)}
          options={WIKI_PICTURES_OPTIONS}
          hint={picturesHint(count, chapters, artStats)}
          error={errors.wikiPictures}
          disabled={heroArt !== 'slideshow'}
          onChange={(choice) => void save('wikiPictures', { wikiPictures: numberOf(choice) })}
        />
        <Segmented
          inline
          label="Open the map"
          value={settings.mapIn === 'browser' ? 'browser' : 'app'}
          options={MAP_IN_OPTIONS}
          error={errors.mapIn}
          onChange={(mapIn) => void save('mapIn', { mapIn })}
        />
        <Toggle
          label="Ask before deleting"
          checked={settings.skipDeleteConfirm !== true}
          error={errors.skipDeleteConfirm}
          onChange={(ask) => void save('skipDeleteConfirm', { skipDeleteConfirm: !ask })}
        />
        {/* Go says where the splash can run at all (#43); elsewhere there is
            nothing to choose. The effective value is derived, so the save
            carries it along for the switch to follow at once. */}
        {settings.loadingSplashAvailable && (
          <Toggle
            label="Loading splash"
            checked={settings.loadingSplashOn ?? false}
            error={errors.loadingSplash}
            onChange={(on) =>
              void save('loadingSplash', { loadingSplash: on, loadingSplashOn: on })
            }
          />
        )}
      </SettingsCard>
    </SettingsSection>
  )
}

/** How long the slider rests before its value is saved, so a drag saves once. */
const DOWNLOAD_LIMIT_SETTLE_MS = 400

function DownloadsSection({ settings, errors, save }: SectionProps) {
  const stored = downloadLimitIndex(settings)
  const [index, setIndex] = useState(stored)
  // A refused save puts the stored value back, and the slider follows it.
  useEffect(() => setIndex(stored), [stored])
  const commit = useEffectEvent((i: number) => {
    void save('downloadLimit', { downloadLimit: DOWNLOAD_LIMIT_STEPS[i] })
  })
  const unsaved = useRef<number | null>(null)
  useEffect(() => {
    unsaved.current = index === stored ? null : index
    if (unsaved.current === null) return
    const t = setTimeout(() => {
      unsaved.current = null
      commit(index)
    }, DOWNLOAD_LIMIT_SETTLE_MS)
    return () => clearTimeout(t)
  }, [index, stored])
  // Settings closing before the slider rests still saves where it stopped.
  useEffect(
    () => () => {
      if (unsaved.current !== null) commit(unsaved.current)
    },
    [],
  )
  const mb = DOWNLOAD_LIMIT_STEPS[index] ?? 0
  return (
    <SettingsSection title="Downloads" icon={Download}>
      <SettingsCard>
        <RangeField
          label="Speed limit"
          valueLabel={downloadLimitLabel(mb)}
          valueTip={downloadLimitTip(mb)}
          min={0}
          max={DOWNLOAD_LIMIT_STEPS.length - 1}
          step={1}
          value={index}
          onChange={setIndex}
          hint={errors.downloadLimit}
        />
      </SettingsCard>
    </SettingsSection>
  )
}

function DeveloperSection({
  settings,
  errors,
  save,
  chapters,
  onShowChapter,
}: SectionProps & {
  chapters: readonly Chapter[]
  onShowChapter: (chapterId: string, page?: ChapterPageSpec['kind']) => void
}) {
  return (
    <SettingsSection title="Developer" icon={Code} collapsible>
      <SettingsCard>
        {chapters.map((c) => (
          <TextField
            key={c.id}
            label={`Local pack for ${c.name}`}
            value={settings.packOverrides?.[c.id] ?? ''}
            placeholder="http://localhost:8080/pack.toml"
            error={errors[`pack:${c.id}`]}
            mono
            onCommit={(v) =>
              void save(`pack:${c.id}`, {
                packOverrides: withPackOverride(settings.packOverrides, c.id, v),
              })
            }
          />
        ))}
      </SettingsCard>
      {/* A preview shows its screen, which is not this one: the chapter is
          opened and every page over it closes (issue 124). Closed until its
          heading is clicked, and only then loaded. */}
      <SubSection title="Preview">
        <Suspense fallback={null}>
          <PreviewSection onStarted={onShowChapter} />
        </Suspense>
      </SubSection>
      <SubSection title="Openings">
        <Suspense fallback={null}>
          <OpeningsSection />
        </Suspense>
      </SubSection>
    </SettingsSection>
  )
}

function BrowseButton({ onClick }: { onClick: () => void }) {
  return (
    <Button onClick={onClick}>
      <Icon icon={FolderOpen} size="sm" />
      <span>Browse</span>
    </Button>
  )
}
