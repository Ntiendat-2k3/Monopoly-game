import { describe, expect, it } from 'vitest'
import { bankrupt, checkSales, liquidationValue, settleCharge, winnerOf } from './debt'
import { rentOf } from './rent'

const sale = (tile: number, levels: number, land = false) => ({ tile, levels, land })

describe('trả nợ, bán nhà đất, phá sản', () => {
  it('CN-08/AC-03: bán 1 nhà ở ô 06 cấp 2 nhận 35, còn cấp 1', () => {
    expect(checkSales([sale(6, 1)], 'kinh', { owners: { '6': 'kinh' }, levels: { '6': 2 } }, 1)).toEqual({
      ok: true, raised: 35, holdings: { owners: { '6': 'kinh' }, levels: { '6': 1 } },
    })
  })

  it('CN-08/AC-04: bán 1 cấp ở khách sạn ô 39 nhận 135, còn cấp 4', () => {
    expect(checkSales([sale(39, 1)], 'kinh', { owners: { '39': 'kinh' }, levels: { '39': 5 } }, 1)).toMatchObject({
      ok: true, raised: 135, holdings: { levels: { '39': 4 } },
    })
  })

  it('CN-08/AC-05: Kính 30 CR có ô 14, đứng ô 39 (thuê 100) thì mở nợ, bán hết được 135', () => {
    const owners = { '37': 'muc', '39': 'muc', '14': 'kinh' }
    const rent = rentOf({ tile: 39, owners })!.rent
    expect(rent).toBe(100)
    const v = liquidationValue('kinh', 30, owners, {}, 1)
    expect(v).toBe(135)
    expect(settleCharge(30, rent, v)).toBe('debt')
  })

  it('CN-08/AC-06: bán ô 14 rồi trả nợ 100 thì còn 35, ô 14 vô chủ', () => {
    const r = checkSales([sale(14, 0, true)], 'kinh', { owners: { '14': 'kinh' }, levels: {} }, 1)
    expect(r).toEqual({ ok: true, raised: 105, holdings: { owners: {}, levels: {} } })
    expect(30 + (r.ok ? r.raised : 0) - 100).toBe(35)
  })

  it('CN-08/AC-07: Kính 10 CR, có ô 01, nợ Mực 100 thì phá sản; Mực nhận 10 CR và ô 01', () => {
    const owners = { '1': 'kinh', '39': 'muc' }
    expect(settleCharge(10, 100, liquidationValue('kinh', 10, owners, {}, 1))).toBe('bankrupt')
    expect(bankrupt('kinh', 'muc', 10, { owners, levels: {} }, 1)).toEqual({
      toCreditor: 10, holdings: { owners: { '1': 'muc', '39': 'muc' }, levels: {} },
    })
  })

  it('CN-08/AC-08: Kính 20 CR, có bến xe 05 và ô 01 cấp 1, rút lá trả 240 thì phá sản, ô về vô chủ', () => {
    const owners = { '1': 'kinh', '5': 'kinh' }
    const levels = { '1': 1 }
    const v = liquidationValue('kinh', 20, owners, levels, 1)
    expect(v).toBe(230)
    expect(settleCharge(20, 240, v)).toBe('bankrupt')
    expect(bankrupt('kinh', '', 20, { owners, levels }, 1)).toEqual({ toCreditor: 0, holdings: { owners: {}, levels: {} } })
  })

  it('CN-08/AC-33: từ vòng 30 bán lại được đủ tiền đã bỏ ra, vòng 29 vẫn 2/3, muộn mấy cũng không lời', () => {
    const h = { owners: { '39': 'kinh' }, levels: { '39': 1 } }
    const all = (round: number) => {
      const r = checkSales([sale(39, 1, true)], 'kinh', h, round)
      return r.ok && r.raised
    }
    expect([29, 30, 40, 90].map(all)).toEqual([400, 600, 600, 600])
    expect(liquidationValue('kinh', 50, h.owners, h.levels, 30)).toBe(650)
    // Phá sản vì nợ Mực: nhà cũng bán theo giá của vòng đó.
    expect([29, 30].map((round) => bankrupt('kinh', 'muc', 10, h, round).toCreditor)).toEqual([145, 210])
  })

  it('CN-08/AC-09: hai người, Kính phá sản thì Mực thắng', () => {
    expect(winnerOf(['muc'])).toBe('muc')
    expect(winnerOf(['muc', 'song'])).toBeNull()
  })
})
