import { Suspense, lazy, useEffect, useState } from 'react'
import type {
  Chapter,
  EngineInfo,
  GameState,
  PackState,
  PrismInstallProgress,
  PrismRelease,
  ServerStatus,
} from '../../types'
import {
  chosenAddress,
  installLabel,
  isPlaceholderAddress,
  isPublished,
  playLabel,
} from '../../lib/manifest'
import { installLine } from '../../lib/prismInstall'
import { packBehind, packVersion } from '../../lib/packState'
import { packHost, packSourceLine } from '../../lib/packSource'
import { serverLine } from '../../lib/serverLine'
import { gameLine } from '../../lib/gameLine'
import { isActive } from '../../stores/useGameStore'
import { useEngineStore } from '../../stores/useEngineStore'
import { Download, Play, RefreshCw, Square } from '../../lib/icons'
import { Button } from '../ui/Button'
import { FactLine } from '../ui/FactLine'
import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/IconButton'

// The approval popup is shown only after the player asks to get Prism, so it
// loads then and stays out of the launcher's first paint and its bundle budget
// (scripts/check-bundle-size.mjs), which the map tool's icon and address took
// the last of (issue 161).
const GetPrism = lazy(() => import('./GetPrism').then((m) => ({ default: m.GetPrism })))

/** The chapter card's bar, one row across it; or a compact panel's foot, Play over its line. */
export type ActionLayout = 'bar' | 'panel'

interface Props {
  /** Where the bar sits; the card's by default. */
  layout?: ActionLayout
  chapter: Chapter
  engine: EngineInfo | null
  status: ServerStatus | undefined
  /** Whether the chapter's Prism instance exists; undefined when unknown. */
  installed: boolean | undefined
  /** A local packwiz serve address from settings, which Install uses instead (#41). */
  devPack: string | undefined
  /** The label of the server address the player picked in the chapter's settings (issue 151); undefined is the first. */
  serverChoice: string | undefined
  /** Whether the player turned on joining the chapter's server on Play (issue 163): the button says Join. */
  joinServer: boolean
  /** The pack URL the chapter's instance syncs from, when the launcher made it. */
  instancePack: string | undefined
  /** Whether the installed pack is its source's current one (#71). */
  packState: PackState | undefined
  /** Where the chapter's game is, from Play to its end (#44). */
  game: GameState | undefined
  launching: boolean
  /** Whether the chapter's instance is being written right now. */
  installing: boolean
  /** Whether the chapter was installed in this session and not played since. */
  installedNow: boolean
  checking: boolean
  /** What getting Prism would download; null when it cannot be offered. */
  release: PrismRelease | null
  /** The install in progress or just finished, from prism:install. */
  install: PrismInstallProgress | null
  onPlay: () => void
  /** Ends the chapter's run at once. */
  onStop: () => void
  onInstall: () => void
  /** Moves an instance the launcher did not set up aside and installs (issue 244). */
  onReinstall: () => void
  onGetPrism: () => void
  onOpenPrismSite: () => void
  onOpenReleasePage: () => void
  onCheckServer: () => void
}

const UPDATE_LABEL = (v: string | null) => (v ? `Update ${v}` : 'Update')

const WORKING = ['downloading', 'unpacking', 'verifying']

/** Keeps the state line's second row when it has nothing to say, so the block stays two lines. */
const BLANK = '\u00a0'

/**
 * The phases in which a stop asks twice: the game has a window or is past it, so a stray click
 * would throw away a world in play. Before that nothing is lost and one click stops.
 */
const CONFIRM_STOP: readonly (GameState['phase'] | undefined)[] = [
  'window',
  'resources',
  'running',
  'stopping',
]

/** How long "Confirm" waits for its second click. */
const CONFIRM_MS = 5000

/**
 * Play, and the state line beside it. The line says what the app knows:
 * whether Prism is there, whether the chapter's instance is, and for a chapter
 * with a server, whether it is up.
 *
 * A chapter whose instance is missing shows Install in Play's place (#24),
 * disabled until its pack is hosted. Install writes the instance; the pack
 * downloads on the first Play, which a notice beside Play says until then,
 * while the server's line stays on the right. An instance
 * that cannot be looked for (unknown) keeps Play, and Prism says the rest.
 *
 * An instance under the chapter's name that the launcher did not set up (no
 * pre-launch command of its own, so no pack URL in the report: one made by
 * hand or by another tool) would start as it is and never sync. Reinstall
 * takes Play's place for it (issue 244): Go moves the folder aside, kept in
 * Prism as a stashed copy, and installs.
 *
 * A developer's local pack (#41) makes Install available without a hosted
 * one, and an instance syncing from anything but the manifest's pack says so.
 *
 * Every Play syncs the pack before the game starts (packwiz does it in Prism's
 * pre-launch step, #71), so there is no update step: Play always reads Play,
 * and a chapter without a server names the pack version the next Play syncs
 * to, the same whether the installed pack is in step or behind its source.
 * When the installed pack is behind its source, a chip beside Play names the
 * version that Play brings ("Update 1.0.15"), read live from the source.
 *
 * Beside Play there is one thing at a time: the launch or the game's rows,
 * else the install notice, else the update chip. The notice wins over the
 * chip because the first Play downloads the source's current pack anyway.
 *
 * While the chapter's game is starting, running or closing (#44) its own line
 * sits beside Play, right after the hand-over to Prism (on a compact panel,
 * in the status line's place), and Play and Install wait. Play becomes Stop, so a start that stalls or a game that has died
 * can be ended at once: one click while the start is only getting ready, and
 * once the game has a window the first click asks "Confirm" for five
 * seconds. Stop and Confirm are red, the danger colour, where Play is the
 * accent. Stop waits, disabled, while the hand-over to Prism has not returned.
 * The server's status stays on the right throughout, so it is still there
 * when the player is launching. A game that has ended says nothing
 * here: a crash, a start that failed or a refused launch is a notice in the
 * corner (`shell/Toasts`), so the bar keeps its shape and the server's line
 * comes back.
 *
 * Without Prism, Play and Install stay where they are and open the popup that
 * gets it (ADR-11), so nothing in the bar moves. The popup follows the install
 * to its end, the state line and the sidebar's downloads section follow it
 * too, and Play waits until it is done. If the release cannot be read, the
 * button opens Prism's website instead.
 */
export function ActionBar({
  layout = 'bar',
  chapter,
  engine,
  status,
  installed,
  devPack,
  serverChoice,
  joinServer,
  instancePack,
  packState,
  game,
  launching,
  installing,
  installedNow,
  checking,
  release,
  install,
  onPlay,
  onStop,
  onInstall,
  onReinstall,
  onGetPrism,
  onOpenPrismSite,
  onOpenReleasePage,
  onCheckServer,
}: Props) {
  const [offering, setOffering] = useState(false)
  const offerPending = useEngineStore((s) => s.offerPending)
  const [confirming, setConfirming] = useState(false)
  const missing = engine !== null && !engine.found
  const working = install !== null && WORKING.includes(install.phase)
  const needsInstall = installed === false
  const foreign = installed === true && !instancePack
  const published = isPublished(chapter) || devPack !== undefined
  const source = installed
    ? packSourceLine(instancePack, chapter.pack.packwiz, chapter.pack.formerPackwiz ?? [])
    : null
  const playing = isActive(game?.phase)
  // A developer preview's request for the popup, taken once.
  useEffect(() => {
    if (!offerPending) return
    useEngineStore.setState({ offerPending: false })
    setOffering(true)
  }, [offerPending])
  // The timer is cleared with the component, and by the click that spends it.
  useEffect(() => {
    if (!confirming) return
    const timer = setTimeout(() => setConfirming(false), CONFIRM_MS)
    return () => clearTimeout(timer)
  }, [confirming])
  const needsConfirm = CONFIRM_STOP.includes(game?.phase)
  const clickStop = () => {
    if (needsConfirm && !confirming) {
      setConfirming(true)
      return
    }
    setConfirming(false)
    onStop()
  }
  // Without Prism, Play and Install are how the player gets it.
  const getPrism = () => (release ? setOffering(true) : onOpenPrismSite())
  const gameRows = gameLine(game, chapter.name)
  const installShown =
    install !== null &&
    (working || install.phase === 'done' || (missing && install.phase === 'failed'))
  // The rows beside Play: the hand-over to Prism, then the live game, for
  // which Play and Install are held. A run that has ended is the corner's.
  let beside: [string, string, string] | null = null
  if (launching) {
    beside = ['◐ Launching', 'Handing over to Prism', 'text-accent']
  } else if (gameRows && playing) {
    beside = gameRows
  }
  // A chapter installed in this session and not played since: its pack is
  // not downloaded yet. The notice sits beside Play, the status line is untouched.
  // It waits while Play is held for a Prism update and while the engine is checked.
  const notice: [string, string, string] | null =
    installedNow &&
    !beside &&
    !installing &&
    !working &&
    engine !== null &&
    !missing &&
    !needsInstall &&
    !foreign
      ? ['● Installed', 'Play to download the pack', 'text-accent']
      : null
  let state = ''
  let meta: string | readonly string[] = ''
  let tone = 'text-accent'
  // Whether the line on the right is the server's, which is the one the
  // refresh button beside it is about.
  let serverShown = false
  if (installing) {
    ;[state, meta] = ['◐ Installing', `Adding ${chapter.instance.id} to Prism`]
  } else if (install && installShown) {
    ;[state, meta] = installLine(install, engine?.found ? 'Updating' : 'Getting')
    if (install.phase === 'failed') tone = 'text-danger'
  } else if (missing) {
    ;[state, meta, tone] = [
      '○ Prism not found',
      release ? 'Kapital Launcher can get it for you' : 'Install Prism Launcher and sign in there',
      'text-danger',
    ]
  } else if (engine === null) {
    ;[state, meta] = ['○ Checking engine', '']
  } else if (needsInstall && !published) {
    ;[state, meta, tone] = ['○ Not published yet', 'Its pack is not hosted yet', 'text-fg-muted']
  } else if (needsInstall) {
    ;[state, meta, tone] = [
      '○ Not installed',
      devPack
        ? `Install from the dev pack at ${packHost(devPack)}`
        : `Install adds ${chapter.instance.id} to Prism`,
      'text-warning',
    ]
  } else if (foreign) {
    ;[state, meta, tone] = ['○ Invalid instance', 'Reinstall required', 'text-warning']
  } else if (source) {
    ;[state, meta, tone] = [...source, 'text-warning']
  } else if (chapter.server) {
    serverShown = true
    // Whether the address in use is still unsettled; the address itself is
    // not on the line (issue 151).
    const pending = isPlaceholderAddress(chosenAddress(chapter.server, serverChoice))
    ;[state, meta] = serverLine(status, pending)
    // A server that is down is a fact the player acts on, so it is red; one
    // nobody has an address for yet is only quiet.
    if (pending) tone = 'text-fg-muted'
    else if (status?.checked && !status.online) tone = 'text-danger'
  } else if (!notice) {
    // A chapter without a server says nothing on the right while the notice
    // stands: its pack is not downloaded, so it is not "Updated".
    const version = packVersion(packState, chapter.pack.version)
    ;[state, meta] = ['● Updated', version ? `Version ${version}` : 'Version pending']
  }

  const panel = layout === 'panel'
  // The installed pack is behind its source, so the next Play updates it: a
  // chip beside Play names the version it brings. Not while a game is starting
  // or running, nor when Install or Reinstall stands in Play's place, nor
  // under the install notice.
  const behind = packBehind(packState) && !beside && !notice && !needsInstall && !foreign
  const updateLabel = UPDATE_LABEL(packVersion(packState, chapter.pack.version))
  // A compact panel's foot has no room beside Play, so the game's rows take
  // the status line's place there and the foot keeps its two rows.
  if (panel && beside) {
    ;[state, meta, tone] = beside
    serverShown = false
  }
  // The rows beside Play: on the card the game's or the notice; on a compact panel only the notice.
  const rows = panel ? notice : (beside ?? notice)
  // Play, and on the card the game's line beside it; on a compact panel one group, which the morph moves.
  const play = (
    <>
      {playing || launching ? (
        <Button variant="stop" onClick={clickStop} disabled={launching}>
          <Icon icon={Square} size="sm" className="fill-current" />
          <span>{needsConfirm && confirming ? 'Confirm' : 'Stop'}</span>
        </Button>
      ) : needsInstall || foreign ? (
        <Button
          variant="play"
          onClick={missing ? getPrism : foreign ? onReinstall : onInstall}
          disabled={!published || installing || working}
        >
          <Icon icon={Download} size="sm" />
          <span>{foreign ? 'Reinstall' : installLabel(chapter)}</span>
        </Button>
      ) : (
        <Button
          variant="play"
          onClick={missing ? getPrism : onPlay}
          disabled={installing || working}
        >
          <Icon icon={Play} size="sm" className="fill-current" />
          <span>{playLabel(chapter, joinServer)}</span>
        </Button>
      )}
      {behind && (
        <span className="border-accent-edge bg-accent-wash text-accent rounded-pill font-ui inline-flex h-6 shrink-0 items-center border px-2.5 text-xs font-medium">
          {updateLabel}
        </span>
      )}
      {rows && (
        <div className="flex max-w-sm min-w-0 flex-col gap-0.5">
          <span className={`font-ui text-xs font-medium ${rows[2]}`}>{rows[0]}</span>
          {/* Truncated to keep the bar one row; the title carries the full detail. */}
          <span className="text-fg-faint truncate text-xs" title={rows[1]}>
            {rows[1]}
          </span>
        </div>
      )}
    </>
  )
  return (
    <section
      data-morph={panel ? undefined : 'actions'}
      className={`flex flex-col gap-3 ${panel ? '' : 'border-line border-b px-7 py-5'}`}
    >
      <div className={`flex items-center ${panel ? 'flex-wrap gap-x-4.5 gap-y-3' : 'gap-3'}`}>
        {panel ? (
          <div data-morph="panel-play" className="flex min-w-0 items-center gap-3">
            {play}
          </div>
        ) : (
          play
        )}
        {!panel && <div className="grow" />}
        <div data-morph={panel ? 'panel-status' : undefined} className="flex items-center gap-2">
          {state && (
            <div className={`flex flex-col gap-0.5 ${panel ? 'items-start' : 'items-end'}`}>
              <span className={`font-ui text-xs font-medium ${tone}`}>{state}</span>
              {meta.length > 0 ? (
                <FactLine facts={meta} className="text-fg-faint text-xs" />
              ) : (
                <span className="text-fg-faint text-xs">{BLANK}</span>
              )}
            </div>
          )}
          {serverShown ? (
            <IconButton
              icon={RefreshCw}
              title="Check the server now"
              size="sm"
              onClick={onCheckServer}
              disabled={checking}
            />
          ) : (
            // A chapter with a server keeps the button's place when another
            // line is shown, so the text does not step sideways.
            chapter.server && <span aria-hidden className="size-8 shrink-0" />
          )}
        </div>
      </div>
      {offering && release && (
        <Suspense fallback={null}>
          <GetPrism
            release={release}
            install={install}
            onConfirm={onGetPrism}
            onCancel={() => setOffering(false)}
            onOpenReleasePage={onOpenReleasePage}
            onOpenPrismSite={onOpenPrismSite}
          />
        </Suspense>
      )}
    </section>
  )
}
