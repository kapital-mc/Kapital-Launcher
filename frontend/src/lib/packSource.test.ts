import { describe, expect, it } from 'vitest'
import { isLocalPack, packHost, packSourceLine } from './packSource'

const hosted = 'https://kapitel-kapital.pages.dev/frangfurd/pack.toml'

describe('packSource', () => {
  it('tells a local packwiz serve from a hosted pack', () => {
    expect(isLocalPack('http://localhost:8080/pack.toml')).toBe(true)
    expect(isLocalPack('http://127.0.0.1:8080/pack.toml')).toBe(true)
    expect(isLocalPack('http://[::1]:8080/pack.toml')).toBe(true)
    expect(isLocalPack(hosted)).toBe(false)
    expect(isLocalPack('not a url')).toBe(false)
  })

  it('works where URL.canParse does not exist (Safari 16, macOS 13)', () => {
    const canParse = Object.getOwnPropertyDescriptor(URL, 'canParse')
    // Removed to stand in for the older WebKit.
    Reflect.deleteProperty(URL, 'canParse')
    try {
      expect(isLocalPack('http://localhost:8080/pack.toml')).toBe(true)
      expect(packHost(hosted)).toBe('kapitel-kapital.pages.dev')
      expect(packHost('not a url')).toBe('not a url')
    } finally {
      if (canParse) Object.defineProperty(URL, 'canParse', canParse)
    }
  })

  it('names the host and port', () => {
    expect(packHost('http://localhost:8080/pack.toml')).toBe('localhost:8080')
    expect(packHost('not a url')).toBe('not a url')
  })

  it("marks an instance that does not sync from the manifest's pack", () => {
    expect(packSourceLine('http://localhost:8080/pack.toml', null)).toEqual([
      '● Dev pack',
      'Syncs from localhost:8080',
    ])
    expect(packSourceLine('https://example.pages.dev/pack.toml', hosted)).toEqual([
      '● Other pack',
      'Syncs from example.pages.dev',
    ])
    expect(packSourceLine(hosted, hosted)).toBeNull()
    expect(packSourceLine(undefined, hosted)).toBeNull()
  })

  it('says nothing for a former address of the pack, which the next Play moves (issue 433)', () => {
    const former = 'https://kapital-packs.alessandrogekeler.workers.dev/frangfurd/pack.toml'
    expect(packSourceLine(former, hosted, [former])).toBeNull()
    expect(packSourceLine(former, hosted)).toEqual([
      '● Other pack',
      `Syncs from ${packHost(former)}`,
    ])
  })
})
