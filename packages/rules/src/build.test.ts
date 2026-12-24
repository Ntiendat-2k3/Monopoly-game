import { describe, expect, it } from 'vitest'
import { checkBuild } from './build'

const at = (tile: number, credits = 2000) => ({ tile, position: tile, player: 'Kinh', credits, owners: { [tile]: 'Kinh' } })

describe('xây ở ô đang đứng', () => {
  it('CN-05/AC-01: xây 1 cấp ở ô 01 dù thiếu ô 03: cấp 1, 2.000 còn 1.950', () => {
    const r = checkBuild({ ...at(1), add: 1, levels: {} })
    expect(r).toEqual({ ok: true, cost: 50, level: 1 })
    expect(2000 - (r.ok ? r.cost : 0)).toBe(1950)
  })

  it('CN-05/AC-02: ô 01 cấp 4 xây 1 cấp thì thành khách sạn, trả 50', () => {
    expect(checkBuild({ ...at(1), add: 1, levels: { '1': 4 } })).toEqual({ ok: true, cost: 50, level: 5 })
  })

  it('CN-05/AC-19: ô 14 cấp 1 xây 2 cấp thì cấp 3, 2.000 còn 1.800', () => {
    expect(checkBuild({ ...at(14), add: 2, levels: { '14': 1 } })).toEqual({ ok: true, cost: 200, level: 3 })
  })
})
