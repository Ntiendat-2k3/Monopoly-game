import { describe, expect, it } from 'vitest'
import { bankrupt, checkMortgage, checkSell, checkUnmortgage, liquidationValue, settleCharge, winnerOf } from './debt'

const pho = { '5': 'kinh', '7': 'kinh', '8': 'kinh' }

describe('trả nợ, thế chấp, phá sản', () => {
  it('CN-08/AC-01: thế chấp ô 08 (giá 120) thì 100 thành 160', () => {
    const r = checkMortgage(8, 'kinh', pho, {}, {})
    expect(r).toEqual({ ok: true, value: 60 })
    expect(100 + (r.ok ? r.value : 0)).toBe(160)
  })

  it('CN-08/AC-02: chuộc ô 08 trả 66, 160 còn 94', () => {
    const r = checkUnmortgage(8, 'kinh', 160, pho, { '8': true })
    expect(r).toEqual({ ok: true, cost: 66 })
    expect(160 - (r.ok ? r.cost : 0)).toBe(94)
  })

  it('CN-08/AC-03: bán nhà ô 05 (cấp 2, 2, 2) nhận 25, cấp 1, kho 26 → 27', () => {
    expect(checkSell(5, 'kinh', pho, { '5': 2, '7': 2, '8': 2 }, { houses: 26, hotels: 12 })).toEqual({
      ok: true,
      refund: 25,
      level: 1,
      bank: { houses: 27, hotels: 12 },
    })
  })

  it('CN-08/AC-04: bán khách sạn ô 23 nhận 75, cấp 4, kho 10 → 6 nhà, 11 → 12 khách sạn', () => {
    const tt = { '19': 'kinh', '21': 'kinh', '23': 'kinh' }
    expect(checkSell(23, 'kinh', tt, { '19': 4, '21': 4, '23': 5 }, { houses: 10, hotels: 11 })).toEqual({
      ok: true,
      refund: 75,
      level: 4,
      bank: { houses: 6, hotels: 12 },
    })
  })

  it.todo('CN-08/AC-05: Kính 30 CR, có ô 08, nợ thuê 44 thì mở nợ (tổng 90 ≥ 44)')
  it.todo('CN-08/AC-06: thế chấp ô 08 khi nợ 44 thì đủ, tự trả: còn 46')
  it.todo('CN-08/AC-07: Kính 10 CR, có ô 01, nợ Mực 44 thì phá sản; Mực nhận 10 CR và ô 01')
  it.todo('CN-08/AC-08: Kính nợ ngân hàng 200 (tổng 195) thì phá sản; lô vô chủ, hết thế chấp, kho 32 nhà')
  it.todo('CN-08/AC-09: hai người, Kính phá sản thì Mực thắng')
})
