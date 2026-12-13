import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import * as App from '../../../wailsjs/go/main/App'
import * as Runtime from '../../../wailsjs/runtime/runtime'
import { BUNDLED_MANIFEST } from '../../lib/manifest'
import { useGameStore } from '../../stores/useGameStore'
import { useWorldStore } from '../../stores/useWorldStore'
import type { Chapter, WorldInfo } from '../../types'
import { WorldCard } from './WorldCard'

vi.mock('../../../wailsjs/go/main/App')
vi.mock('../../../wailsjs/runtime/runtime')

const base = BUNDLED_MANIFEST.chapters.find((c) => c.id === 'luxemburg')!
const luxemburg: Chapter = {
  ...base,
  pack: {
    ...base.pack,
    world: { url: 'https://x/w.zip', sha256: 'a'.repeat(64), bytes: 4 * 1024 ** 3 },
  },
}
const info: WorldInfo = {
  chapterId: 'luxemburg',
  available: true,
  reason: '',
  saveName: 'Luxemburg',
  sizeBytes: 4 * 1024 ** 3,
  exists: false,
  partialBytes: 0,
  running: false,
  downloading: false,
}

describe('The world card', () => {
  let hear: (p: unknown) => void
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(window, { go: {} })
    useWorldStore.setState({
      byChapter: {},
      progress: {},
      unavailable: false,
      readError: {},
      cancelling: {},
    })
    useGameStore.setState({ states: {} })
    vi.mocked(App.GetWorld).mockResolvedValue(info as never)
    vi.mocked(Runtime.EventsOn).mockImplementation(((_: string, cb: (p: unknown) => void) => {
      hear = cb
      return () => undefined
    }) as never)
    useWorldStore.getState().listen()
  })
  afterEach(() => {
    cleanup()
    Reflect.deleteProperty(window, 'go')
  })

  it('shows the size and downloads on click', async () => {
    let finish!: (v: unknown) => void
    vi.mocked(App.DownloadWorld).mockReturnValueOnce(new Promise((r) => (finish = r)) as never)
    render(<WorldCard chapter={luxemburg} />)
    expect(screen.getByText('Luxemburg world')).toBeInTheDocument()
    expect(screen.getByText('4.0 GB')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Download' }))
    expect(App.DownloadWorld).toHaveBeenCalledWith('luxemburg', false)
    act(() =>
      hear({
        chapterId: 'luxemburg',
        phase: 'unpacking',
        received: 1024 ** 3,
        total: 2 * 1024 ** 3,
      }),
    )
    expect(screen.getByText('Unpacking')).toBeInTheDocument()
    expect(screen.getByText('1.0 GB of 2.0 GB')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    await act(async () => finish({ ...info, exists: true }))
    expect(screen.getByText('The world is in Saves.')).toBeInTheDocument()
    // Issue 419: the Storage section is measured again with the new save in it.
    expect(App.GetChapterStorage).toHaveBeenCalledWith('luxemburg')
  })

  it('asks before replacing a save of the same name', async () => {
    vi.mocked(App.GetWorld).mockResolvedValue({ ...info, exists: true } as never)
    vi.mocked(App.DownloadWorld).mockResolvedValue({ ...info, exists: true } as never)
    render(<WorldCard chapter={luxemburg} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Download' }))
    expect(App.DownloadWorld).not.toHaveBeenCalled()
    expect(screen.getByText('Saves has a Luxemburg world.')).toBeInTheDocument()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Replace' })))
    expect(App.DownloadWorld).toHaveBeenCalledWith('luxemburg', true)
  })

  it('says why Download is held', async () => {
    vi.mocked(App.GetWorld).mockResolvedValue({
      ...info,
      available: false,
      reason: 'Install Luxemburg first.',
    } as never)
    render(<WorldCard chapter={luxemburg} />)
    expect(await screen.findByText('Install Luxemburg first.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download' })).toBeDisabled()
  })

  it('deletes a save already there after the popup asks', async () => {
    vi.mocked(App.GetWorld)
      .mockResolvedValueOnce({ ...info, exists: true } as never)
      .mockResolvedValue(info as never)
    vi.mocked(App.ClearChapterStorage).mockResolvedValue({ items: [] } as never)
    render(<WorldCard chapter={luxemburg} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }))
    expect(App.ClearChapterStorage).not.toHaveBeenCalled()
    const popup = screen.getByRole('dialog')
    expect(popup).toHaveTextContent('Luxemburg world')
    expect(screen.queryByText("Don't ask me again")).toBeNull()
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Confirm' })))
    expect(App.ClearChapterStorage).toHaveBeenCalledWith('luxemburg', 'saves', 'Luxemburg')
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
  })

  it('offers no Delete without a save', async () => {
    render(<WorldCard chapter={luxemburg} />)
    await screen.findByRole('button', { name: 'Download' })
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
  })
})
