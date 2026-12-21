import { describe, expect, it } from 'vitest'
import { resolveAuction } from './auction'

describe('đấu giá kín', () => {
  it('CN-03/AC-04: Kính 70, Mực 90 thì Mực thắng, trả 90', () => {
    expect(resolveAuction({ Kinh: 70, Muc: 90 }, 1, ['Kinh', 'Muc'])).toEqual({ winner: 'Muc', price: 90 })
  })

  it('CN-03/AC-05: mọi người bỏ qua thì không ai thắng, lô vẫn vô chủ', () => {
    expect(resolveAuction({ Kinh: 0, Muc: 0 }, 1, ['Kinh', 'Muc'])).toEqual({ none: true })
  })

  it('CN-03/AC-06: Kính 80, Mực 80, Sóng 50 thì vòng 2 chỉ Kính và Mực', () => {
    const r = resolveAuction({ Kinh: 80, Muc: 80, Song: 50 }, 1, ['Muc', 'Song', 'Kinh'])
    expect('rebid' in r && [...r.rebid].sort()).toEqual(['Kinh', 'Muc'])
  })

  it('CN-03/AC-07: vòng 2 Kính 100, Mực 100, ưu tiên Mực → Sóng → Kính thì Mực thắng 100', () => {
    expect(resolveAuction({ Kinh: 100, Muc: 100 }, 2, ['Muc', 'Song', 'Kinh'])).toEqual({ winner: 'Muc', price: 100 })
  })
})
