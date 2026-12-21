import { describe, expect, it } from 'vitest'
import { checkBuild } from './build'

const KINH_DU_KHU = { '1': 'Kinh', '2': 'Kinh', '4': 'Kinh' }

describe('xây nhà và khách sạn', () => {
  it('CN-05/AC-01: Kính đủ khu xây ô 01 thì cấp 1, trả 50 (1.500 còn 1.450), kho 31 nhà', () => {
    const r = checkBuild(1, 'Kinh', 1500, KINH_DU_KHU, {}, { houses: 32, hotels: 12 })
    expect(r).toEqual({ ok: true, cost: 50, level: 1, bank: { houses: 31, hotels: 12 } })
    expect(1500 - (r.ok ? r.cost : 0)).toBe(1450)
  })

  it('CN-05/AC-02: cả khu cấp 4, xây ô 01 thì khách sạn, trả 50, kho 24 nhà 11 khách sạn', () => {
    const r = checkBuild(1, 'Kinh', 1500, KINH_DU_KHU, { '1': 4, '2': 4, '4': 4 }, { houses: 20, hotels: 12 })
    expect(r).toEqual({ ok: true, cost: 50, level: 5, bank: { houses: 24, hotels: 11 } })
  })
})
