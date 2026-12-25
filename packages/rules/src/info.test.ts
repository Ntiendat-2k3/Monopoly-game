import { describe, expect, it } from 'vitest'
import { tileInfo } from './info'

const none = { owners: {}, levels: {} }

describe('thông tin ô', () => {
  it('CN-15/AC-01: ô 09 vô chủ cho giá, thuê, thuê sau nâng cấp và số dư nếu mua', () => {
    expect(tileInfo({ ...none, tile: 9, me: 'kinh', credits: 1500 })).toEqual({
      owner: '', price: 120, level: 0, rent: 8, dice: 0, nextRent: 40, takeOver: null, festival: false,
      deal: { kind: 'buy', amount: 120, after: 1380 },
    })
    expect(tileInfo({ ...none, tile: 9, me: 'kinh', credits: 100 })?.deal?.after).toBe(-20)
    expect(tileInfo({ ...none, tile: 2, me: 'kinh', credits: 100 })).toBeNull()
  })

  it('CN-15/AC-02: đủ khu thì thuê gấp đôi, có phí xây; khách sạn thì hết nâng cấp', () => {
    const owners = { '6': 'kinh', '8': 'kinh', '9': 'kinh' }
    const info = tileInfo({ ...none, owners, tile: 9, me: 'kinh', credits: 500 })
    expect(info).toMatchObject({ rent: 16, nextRent: 40, deal: { kind: 'build', amount: 50, after: 450 } })
    expect(tileInfo({ owners, levels: { '9': 5 }, tile: 9, me: 'kinh', credits: 500 })).toMatchObject({ rent: 450, nextRent: null, deal: null })
  })

  it('CN-15/AC-03: ô của người khác cho số dư nếu trả thuê; bến xe theo số bến', () => {
    const view = { me: 'kinh', credits: 300, owners: { '14': 'muc', '5': 'muc' }, levels: { '14': 2 } }
    expect(tileInfo({ ...view, tile: 14 })).toMatchObject({ rent: 180, nextRent: 375, deal: { kind: 'rent', amount: 180, after: 120 } })
    expect(tileInfo({ ...view, tile: 5 })).toMatchObject({ rent: 25, nextRent: 50 })
  })

  it('CN-24/AC-03: vòng 30 thì ô 14 cấp 2 thuê 360, thêm một cấp 750, trả xong còn 40', () => {
    expect(tileInfo({ me: 'kinh', credits: 400, levels: { '14': 2 }, round: 30, tile: 14, owners: { '14': 'muc' } })).toMatchObject({
      rent: 360, nextRent: 750, deal: { kind: 'rent', amount: 360, after: 40 },
    })
  })
})
