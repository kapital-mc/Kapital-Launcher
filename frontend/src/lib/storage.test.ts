import { describe, expect, it } from 'vitest'
import type { StorageItem } from '../types'
import {
  alwaysAsks,
  asksTwice,
  canDelete,
  hasRows,
  serverName,
  storageDetail,
  storageGroups,
  storageKey,
  storageTitle,
} from './storage'

const item = (over: Partial<StorageItem>): StorageItem => ({
  kind: 'other',
  name: '',
  label: '',
  bytes: 1024 * 1024 * 3,
  files: 2,
  lastModified: '',
  ...over,
})

describe('storage rows', () => {
  it('names a terrain folder by its server', () => {
    const current = item({
      kind: 'terrain',
      name: '1790374988_frangfurd',
      label: '1790374988_frangfurd',
    })
    const old = item({
      kind: 'terrain',
      name: 'Frangfurd+%28Germany%29',
      label: 'Frangfurd (Germany)',
    })
    expect(serverName(current)).toBe('frangfurd')
    expect(serverName(old)).toBe('Frangfurd (Germany)')
    expect(storageTitle(old)).toBe('Frangfurd (Germany)')
    expect(serverName(item({ kind: 'terrain', name: 'raw' }))).toBe('raw')
    expect(storageKey(old)).toBe('terrain/Frangfurd+%28Germany%29')
  })

  it('offers a delete only for what Go deletes', () => {
    const kinds = [
      'terrain',
      'terrainDownload',
      'worldDownload',
      'worldMap',
      'minimap',
      'serverMap',
      'saves',
      'replays',
      'screenshots',
      'logs',
      'mods',
      'other',
    ]
    expect(kinds.filter((kind) => asksTwice(item({ kind })))).toEqual([
      'terrain',
      'terrainDownload',
      'worldDownload',
      'worldMap',
      'saves',
      'replays',
      'screenshots',
    ])
    expect(kinds.filter((kind) => alwaysAsks(item({ kind })))).toEqual(['saves'])
    expect(kinds.filter((kind) => canDelete(item({ kind })))).toEqual([
      'terrain',
      'terrainDownload',
      'worldDownload',
      'worldMap',
      'serverMap',
      'saves',
      'replays',
      'screenshots',
      'logs',
    ])
  })

  it('gathers a mod’s rows into one group, in a fixed order, and leaves out empty groups', () => {
    const groups = storageGroups([
      item({ kind: 'terrain', name: 'a', bytes: 5 }),
      item({ kind: 'terrain', name: 'b', bytes: 3 }),
      item({ kind: 'terrainDownload', bytes: 2 }),
      item({ kind: 'minimap', bytes: 1 }),
      item({ kind: 'serverMap', bytes: 2 }),
      item({ kind: 'mods', bytes: 7 }),
      item({ kind: 'saves', name: 'Convert', bytes: 4 }),
      item({ kind: 'saves', name: 'Test', bytes: 1 }),
      item({ kind: 'worldDownload', bytes: 9 }),
      item({ kind: 'replays', name: 'firefly.zip', bytes: 8 }),
      item({ kind: 'other', bytes: 6 }),
    ])
    expect(groups.map((g) => [g.id, g.bytes, g.items.length])).toEqual([
      ['terrain', 10, 3],
      ['map', 3, 2],
      ['saves', 14, 3],
      ['replays', 8, 1],
      ['mods', 7, 1],
      ['other', 6, 1],
    ])
    expect(groups.map(hasRows)).toEqual([true, true, true, true, false, false])
    expect(groups[2]!.title).toBe('Saves')
    expect(groups[0]!.title).toBe('Distant Horizons')
    expect(groups[1]!.title).toBe('Maps')
    expect(groups[3]!.title).toBe('Replays')
  })

  it('says each row’s size and what to know about it', () => {
    expect(storageDetail(item({ kind: 'screenshots', files: 1 }))).toEqual(['3.0 MB', '1 picture'])
    expect(storageDetail(item({ kind: 'logs' }))).toEqual(['3.0 MB', '2 files'])
    expect(storageDetail(item({ kind: 'mods' }))).toEqual(['3.0 MB'])
    for (const kind of ['worldMap', 'minimap', 'serverMap', 'terrainDownload', 'worldDownload'])
      expect(storageDetail(item({ kind, lastModified: '2026-10-20T19:40:00Z' }), 'en-GB')).toEqual([
        '3.0 MB',
        'Last written 20 Oct 2026',
      ])
    expect(
      storageDetail(item({ kind: 'terrain', lastModified: '2026-10-20T19:40:00Z' }), 'en-GB'),
    ).toEqual(['3.0 MB', 'Last written 20 Oct 2026'])
    expect(storageDetail(item({ kind: 'terrain' }))).toEqual(['3.0 MB'])
    expect(
      storageDetail(item({ kind: 'saves', lastModified: '2026-10-12T16:19:00Z' }), 'en-GB'),
    ).toEqual(['3.0 MB', 'Last played 12 Oct 2026'])
    expect(storageTitle(item({ kind: 'saves', name: 'Convert' }))).toBe('Convert')
    expect(storageDetail(item({ kind: 'other' }))).toEqual(['3.0 MB'])
    expect(storageTitle(item({ kind: 'minimap' }))).toBe('Minimap and waypoints')
    expect(storageTitle(item({ kind: 'serverMap' }))).toBe('Server map')
    expect(storageTitle(item({ kind: 'replays', name: '2026-10-26T01_22_36-firefly.zip' }))).toBe(
      '2026-10-26T01_22_36-firefly',
    )
    expect(storageDetail(item({ kind: 'replays', lastModified: '2026-10-20T19:40:00Z' }))).toEqual([
      '3.0 MB',
    ])
  })
})
