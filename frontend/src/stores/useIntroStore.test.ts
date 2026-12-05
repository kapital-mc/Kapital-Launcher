import { describe, expect, it } from 'vitest'
import { useIntroStore } from './useIntroStore'

describe('useIntroStore', () => {
  it('makes each play a new replay, the same opening too', () => {
    useIntroStore.getState().play('sea')
    const first = useIntroStore.getState().replay
    useIntroStore.getState().play('sea')
    const second = useIntroStore.getState().replay
    expect(second?.id).toBe('sea')
    expect(second?.n).toBe((first?.n ?? 0) + 1)
  })
})
