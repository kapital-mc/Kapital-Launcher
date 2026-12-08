import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import * as Bindings from '../../../wailsjs/go/main/App'
import { LaunchIntro } from './LaunchIntro'
import { FULL_IDS, MINIMAL_IDS } from './openings/ids'
import { useIntroStore } from '../../stores/useIntroStore'

vi.mock('../../../wailsjs/go/main/App')

/** The Web Animations API and image decoding, which jsdom lacks, for one test. */
function withAnimations() {
  const started: Animation[] = []
  const animate = vi.fn(() => {
    const a = {
      cancel: vi.fn(),
      pause: vi.fn(),
      startTime: null,
      onfinish: null as (() => void) | null,
    } as unknown as Animation
    started.push(a)
    return a
  })
  Object.defineProperty(Element.prototype, 'animate', { value: animate, configurable: true })
  Object.defineProperty(document, 'timeline', { value: { currentTime: 1234 }, configurable: true })
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    value: () => Promise.resolve(),
    configurable: true,
  })
  return { animate, started }
}

beforeEach(() => {
  vi.mocked(Bindings.NextOpening).mockReset().mockResolvedValue('maglev')
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  delete (Element.prototype as { animate?: unknown }).animate
  delete (HTMLImageElement.prototype as { decode?: unknown }).decode
  delete (document as { timeline?: unknown }).timeline
})

describe('LaunchIntro', () => {
  it('is not there without the Web Animations API', () => {
    render(<LaunchIntro />)
    expect(screen.queryByTestId('launch-intro')).toBeNull()
    expect(Bindings.NextOpening).not.toHaveBeenCalled()
  })

  it('is not there with reduced motion', () => {
    withAnimations()
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    render(<LaunchIntro />)
    expect(screen.queryByTestId('launch-intro')).toBeNull()
  })

  it('plays the opening Go picks and goes when its cover has faded', async () => {
    const { started } = withAnimations()
    render(<LaunchIntro />)
    const intro = screen.getByTestId('launch-intro')
    expect(Bindings.NextOpening).toHaveBeenCalledWith([...MINIMAL_IDS], [...FULL_IDS])
    // The maglev's eight cars.
    await vi.waitFor(() => expect(intro.querySelectorAll('.pixelated')).toHaveLength(8))
    // Made paused, then all started on one frame once the page has settled.
    expect(started.every((a) => vi.mocked(a.pause).mock.calls.length === 1)).toBe(true)
    await vi.waitFor(() => expect(started.every((a) => a.startTime === 1234)).toBe(true))
    const cover = started.at(-1)
    act(() => cover?.onfinish?.call(cover, new Event('finish') as AnimationPlaybackEvent))
    expect(screen.queryByTestId('launch-intro')).toBeNull()
  })

  it('plays one of its own when the pick is not an opening', async () => {
    const { started } = withAnimations()
    vi.mocked(Bindings.NextOpening).mockRejectedValue('settings unreadable')
    render(<LaunchIntro />)
    await vi.waitFor(() => expect(started.length).toBeGreaterThan(1))
    expect(screen.getByTestId('launch-intro').childElementCount).toBeGreaterThan(0)
  })

  it('plays an opening asked for again without asking Go', async () => {
    const { started } = withAnimations()
    render(<LaunchIntro />)
    await vi.waitFor(() => expect(started.length).toBeGreaterThan(1))
    const first = started.at(-1)
    act(() => first?.onfinish?.call(first, new Event('finish') as AnimationPlaybackEvent))
    expect(screen.queryByTestId('launch-intro')).toBeNull()
    act(() => useIntroStore.getState().play('maglev'))
    const intro = screen.getByTestId('launch-intro')
    await vi.waitFor(() => expect(intro.querySelectorAll('.pixelated')).toHaveLength(8))
    expect(Bindings.NextOpening).toHaveBeenCalledTimes(1)
  })
})
