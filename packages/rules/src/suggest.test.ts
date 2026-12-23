import { describe, expect, it } from 'vitest'
import { suggestTrades } from './trade'

const own = (kinh: number[], muc: number[], song: number[] = []) =>
  Object.fromEntries([...kinh.map((t) => [t, 'kinh']), ...muc.map((t) => [t, 'muc']), ...song.map((t) => [t, 'song'])])
const all = ['kinh', 'muc', 'song']

describe('gợi ý giao dịch', () => {
  it('CN-23/AC-01: Kính có 05, 07, Mực có 08: gợi ý mua 08 với 280 CR', () => {
    expect(suggestTrades('kinh', own([5, 7], [8]), all)).toEqual([
      {
        district: 'pho-bi-danh',
        offer: {
          from: 'kinh',
          to: 'muc',
          give: { tiles: [], credits: 280, cards: [] },
          get: { tiles: [8], credits: 0, cards: [] },
        },
      },
    ])
  })

  it('CN-23/AC-02: đổi 01 lấy 08 thì cả hai đủ khu: Kính bù 60, phía Mực thấy ngược lại', () => {
    const owners = own([5, 7, 1], [8, 2, 4])
    expect(suggestTrades('kinh', owners, all).map((s) => s.offer)).toContainEqual({
      from: 'kinh',
      to: 'muc',
      give: { tiles: [1], credits: 60, cards: [] },
      get: { tiles: [8], credits: 0, cards: [] },
    })
    expect(suggestTrades('muc', owners, all).map((s) => s.offer)).toContainEqual({
      from: 'muc',
      to: 'kinh',
      give: { tiles: [8], credits: 0, cards: [] },
      get: { tiles: [1], credits: 60, cards: [] },
    })
  })

  it('CN-23/AC-03: thiếu lô của hai người, còn lô vô chủ, chưa có lô nào hoặc đã đủ khu thì không gợi ý', () => {
    expect(suggestTrades('kinh', own([5], [7], [8]), all)).toEqual([])
    expect(suggestTrades('kinh', own([5], [7]), all)).toEqual([])
    expect(suggestTrades('kinh', own([], [5, 7, 8]), all)).toEqual([])
    expect(suggestTrades('kinh', own([5, 7, 8], []), all)).toEqual([])
  })

  it('CN-23/AC-04: người giữ lô không giao dịch được (bot, đã phá sản) thì không gợi ý', () => {
    expect(suggestTrades('kinh', own([5, 7], [8]), ['song'])).toEqual([])
  })
})
