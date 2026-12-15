import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { SidebarButton } from './SidebarButton'

function button(launcher: { compact: boolean; held: boolean }, onToggleSidebar = vi.fn()) {
  const choose = vi.fn()
  render(
    <SidebarButton
      size="sm"
      sidebarCompact={false}
      onToggleSidebar={onToggleSidebar}
      launcher={{ ...launcher, choose }}
    />,
  )
  return { choose, onToggleSidebar }
}

describe('SidebarButton', () => {
  afterEach(cleanup)

  it('narrows the sidebar on a click and opens the launcher menu on a right-click', async () => {
    const { choose, onToggleSidebar } = button({ compact: false, held: false })
    const trigger = screen.getByRole('button', { name: 'Compact Sidebar' })
    fireEvent.click(trigger)
    expect(onToggleSidebar).toHaveBeenCalledOnce()
    expect(screen.queryByRole('menu')).toBeNull()

    fireEvent.contextMenu(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const item = await screen.findByRole('menuitem', { name: 'Compact launcher' })
    await waitFor(() =>
      expect(screen.getByRole('menu')).toContainElement(document.activeElement as HTMLElement),
    )
    fireEvent.click(item)
    expect(choose).toHaveBeenCalledWith(true)
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  })

  it('goes back to the full launcher on a click while compact', () => {
    const { choose, onToggleSidebar } = button({ compact: true, held: false })
    fireEvent.click(screen.getByRole('button', { name: 'Full Launcher' }))
    expect(choose).toHaveBeenCalledWith(false)
    expect(onToggleSidebar).not.toHaveBeenCalled()
  })

  it('greys out the full launcher while the window is too small for it', async () => {
    const { choose } = button({ compact: true, held: true })
    fireEvent.contextMenu(screen.getByRole('button', { name: 'Full Launcher' }))
    const item = await screen.findByRole('menuitem', { name: 'Full launcher' })
    expect(item).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(item)
    expect(choose).not.toHaveBeenCalled()
  })

  it('closes the menu on Escape and on a press outside it', async () => {
    button({ compact: false, held: false })
    const trigger = screen.getByRole('button', { name: 'Compact Sidebar' })
    fireEvent.contextMenu(trigger)
    fireEvent.keyDown(await screen.findByRole('menu'), { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    await waitFor(() => expect(trigger).toHaveFocus())
    fireEvent.contextMenu(trigger)
    await screen.findByRole('menu')
    fireEvent.pointerDown(document.body)
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  })
})
