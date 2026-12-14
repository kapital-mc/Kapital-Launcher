import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { FactLine } from './FactLine'

afterEach(cleanup)

describe('FactLine', () => {
  it('sets each fact apart and leaves out the ones that do not apply', () => {
    const { container } = render(<FactLine facts={['215 MB', false, '40 pictures', null]} />)
    expect(screen.getByText('215 MB')).toBeInTheDocument()
    expect(screen.getByText('40 pictures')).toBeInTheDocument()
    expect(container.firstElementChild?.children).toHaveLength(2)
    expect(container.textContent).not.toMatch(/[·•|]/)
  })

  it('takes one fact as a plain string', () => {
    render(<FactLine facts="Luxemburg" />)
    expect(screen.getByText('Luxemburg')).toBeInTheDocument()
  })
})
