import { describe, expect, it } from 'vitest'
import { tileInfo } from './info'

const none = { owners: {}, levels: {}, mortgaged: {} }

describe('CN-15 thông tin ô', () => {
  it('CN-15/AC-01: ô vô chủ cho giá, thuê, thuê sau nâng cấp và số dư nếu mua', () => {
    expect(tileInfo({ ...none, tile: 8, me: 'kinh', credits: 1500 })).toEqual({
      owner: '', price: 120, level: 0, mortgaged: false, rent: 8, nextRent: 40,
      deal: { kind: 'buy', amount: 120, after: 1380 },
    })
    expect(tileInfo({ ...none, tile: 8, me: 'kinh', credits: 100 })?.deal?.after).toBe(-20)
    expect(tileInfo({ ...none, tile: 3, me: 'kinh', credits: 100 })).toBeNull()
  })

  it('CN-15/AC-02: đủ khu thì thuê gấp đôi, có số dư nếu xây; khách sạn thì hết nâng cấp', () => {
    const owners = { '5': 'kinh', '7': 'kinh', '8': 'kinh' }
    const info = tileInfo({ ...none, owners, tile: 8, me: 'kinh', credits: 500 })
    expect(info).toMatchObject({ rent: 16, nextRent: 40, deal: { kind: 'build', amount: 50, after: 450 } })
    const hotel = tileInfo({ ...none, owners, levels: { '8': 5 }, tile: 8, me: 'kinh', credits: 500 })
    expect(hotel).toMatchObject({ rent: 600, nextRent: null, deal: null })
  })

  it('CN-15/AC-03: ô của người khác cho số dư nếu trả thuê; phà theo số phà; thế chấp thì không thu', () => {
    const view = { me: 'kinh', credits: 300 }
    const owners = { '4': 'muc', '6': 'muc' }
    const levels = { '4': 2 }
    expect(tileInfo({ ...view, tile: 4, owners, levels, mortgaged: {} })).toMatchObject({
      rent: 90, nextRent: 270, deal: { kind: 'rent', amount: 90, after: 210 },
    })
    expect(tileInfo({ ...view, tile: 6, owners, levels, mortgaged: {} })?.rent).toBe(50)
    expect(tileInfo({ ...view, tile: 6, owners: { ...owners, '18': 'muc' }, levels, mortgaged: {} })?.rent).toBe(100)
    expect(tileInfo({ ...view, tile: 4, owners, levels: {}, mortgaged: { '4': true } })).toMatchObject({
      mortgaged: true, rent: 0, deal: null,
    })
  })

  it('CN-24/AC-03: vòng 30 thì thuê, thuê sau nâng cấp và số dư đều theo mức gấp đôi', () => {
    const view = { me: 'kinh', credits: 300, levels: { '4': 2 }, mortgaged: {}, round: 30 }
    expect(tileInfo({ ...view, tile: 4, owners: { '4': 'muc' } })).toMatchObject({
      rent: 180, nextRent: 540, deal: { kind: 'rent', amount: 180, after: 120 },
    })
  })
})
