import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { GetPrism } from './GetPrism'
import type { PrismRelease } from '../../types'

const release: PrismRelease = {
  version: '11.1.1',
  asset: 'PrismLauncher-macOS-11.1.1.zip',
  url: 'https://github.com/PrismLauncher/PrismLauncher/releases/download/11.1.1/x.zip',
  size: 41.6 * 1024 * 1024,
  digest: 'sha256:00',
  page: 'https://github.com/PrismLauncher/PrismLauncher/releases/tag/11.1.1',
  installed: '',
  updateAvailable: false,
}

function open() {
  const calls = {
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    onOpenReleasePage: vi.fn(),
    onOpenPrismSite: vi.fn(),
  }
  render(<GetPrism release={release} install={null} {...calls} />)
  return calls
}

describe('GetPrism', () => {
  afterEach(cleanup)

  it('is a modal dialog with the version, size, source and licence (ADR-11)', () => {
    open()
    const dialog = screen.getByRole('dialog', { name: 'Get Prism Launcher' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(within(dialog).getByText('Version 11.1.1')).toBeInTheDocument()
    expect(within(dialog).getByText('41.6 MB')).toBeInTheDocument()
    expect(within(dialog).getByText('GPL-3.0')).toBeInTheDocument()
    expect(dialog).toHaveTextContent("Prism's releases on GitHub")
    expect(dialog).toHaveFocus()
  })

  it('floats over the window instead of taking room in the action bar', () => {
    const { container } = render(<div />)
    open()
    const dialog = screen.getByRole('dialog')
    expect(container).not.toContainElement(dialog)
    // The box's grandparent holds the whole window; between them is the layer that centres
    // it, and the cover is the grandparent's first child.
    const root = dialog.parentElement?.parentElement
    expect(root).toHaveClass('fixed', 'inset-0')
    expect(root?.firstElementChild).toHaveClass('scrim-wash')
  })

  it('downloads only on Download', () => {
    const calls = open()
    fireEvent.click(screen.getByRole('button', { name: 'Download' }))
    expect(calls.onConfirm).toHaveBeenCalledOnce()
    expect(calls.onCancel).not.toHaveBeenCalled()
  })

  it('cancels on Not now, Escape and a click on the cover, and not on a click inside', () => {
    const calls = open()
    fireEvent.click(screen.getByRole('dialog'))
    expect(calls.onCancel).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.click(screen.getByRole('dialog').parentElement!.parentElement!.firstElementChild!)
    expect(calls.onCancel).toHaveBeenCalledTimes(3)
    expect(calls.onConfirm).not.toHaveBeenCalled()
  })

  it('opens the release notes and the website from its links', () => {
    const calls = open()
    fireEvent.click(screen.getByRole('button', { name: "What's in 11.1.1" }))
    fireEvent.click(screen.getByRole('button', { name: "Prism's website" }))
    expect(calls.onOpenReleasePage).toHaveBeenCalledOnce()
    expect(calls.onOpenPrismSite).toHaveBeenCalledOnce()
  })

  it('gives focus back to what had it when it closes', () => {
    render(<button type="button">Get Prism Launcher</button>)
    const trigger = screen.getByRole('button', { name: 'Get Prism Launcher' })
    trigger.focus()
    const calls = {
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
      onOpenReleasePage: vi.fn(),
      onOpenPrismSite: vi.fn(),
    }
    const { unmount } = render(<GetPrism release={release} install={null} {...calls} />)
    expect(trigger).not.toHaveFocus()
    unmount()
    expect(trigger).toHaveFocus()
  })

  it('follows the install: the bar, then what is next, or the error and Try again', () => {
    const calls = {
      onConfirm: vi.fn(),
      onCancel: vi.fn(),
      onOpenReleasePage: vi.fn(),
      onOpenPrismSite: vi.fn(),
    }
    const { rerender } = render(
      <GetPrism
        release={release}
        install={{ phase: 'downloading', received: 10, total: 40, error: '' }}
        {...calls}
      />,
    )
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25')
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Hide' }))
    expect(calls.onCancel).toHaveBeenCalledOnce()
    rerender(
      <GetPrism
        release={release}
        install={{ phase: 'done', received: 0, total: 0, error: '' }}
        {...calls}
      />,
    )
    expect(screen.getByRole('dialog')).toHaveTextContent('Prism is ready')
    rerender(
      <GetPrism
        release={release}
        install={{ phase: 'failed', received: 0, total: 0, error: 'digest mismatch' }}
        {...calls}
      />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('digest mismatch')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(calls.onConfirm).toHaveBeenCalledOnce()
  })
})
