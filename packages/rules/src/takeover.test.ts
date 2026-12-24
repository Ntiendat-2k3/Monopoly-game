import { describe, expect, it } from 'vitest'
import { rentOf } from './rent'
import { canTakeOver, takeOverPrice } from './takeover'

describe('mua lại đất', () => {
  it('CN-27/AC-01: ô 27 cấp 2: trả thuê 330 rồi mua lại 1.120, 1.870 còn 420', () => {
    const owners = { '27': 'Muc' }
    const levels = { '27': 2 }
    const rent = rentOf({ tile: 27, owners, levels })!.rent
    expect(rent).toBe(330)
    const price = canTakeOver({ tile: 27, player: 'Kinh', credits: 1870 - rent, owners, levels })
    expect(price).toBe(1120)
    expect(1870 - rent - price!).toBe(420)
    expect(takeOverPrice(27, 2)).toBe(1120)
  })

  it('CN-27/AC-03: khách sạn, bến xe, công ty, không đủ tiền thì không được mua lại', () => {
    const owners = { '27': 'Muc', '5': 'Muc', '12': 'Muc', '1': 'Muc' }
    const can = (tile: number, credits: number) => canTakeOver({ tile, player: 'Kinh', credits, owners, levels: { '27': 5 } })
    expect([can(27, 9999), can(5, 9999), can(12, 9999), can(1, 119)]).toEqual([null, null, null, null])
    expect(can(1, 120)).toBe(120)
  })
})
