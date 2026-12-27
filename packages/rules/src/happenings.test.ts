import { describe, expect, it } from 'vitest'
import { CARDS, newDecks } from './cards'
import { DRIFTS, NO_THIEF, catchThief, driftAmount, driftAt, kindCard, openDrift, passes, poorestAt, stormHits, stormWarning, takePass, thiefMove } from './happenings'

const at = (id: string, position: number, credits = 500) => ({ id, position, credits })
const none = { owners: {}, levels: {} }

describe('CN-38: chuyện bất ngờ lúc sang vòng', () => {
  it('CN-38/AC-04: trộm tới từ vòng 3 ở một ô trống người, trong bao sẵn 50 CR, chưa móc túi ai', () => {
    expect(thiefMove(NO_THIEF, 2, [at('K', 0)], () => 0)).toEqual({ thief: NO_THIEF, from: -1, robbed: [] })
    expect(thiefMove(NO_THIEF, 3, [at('K', 0), at('M', 1)], () => 0)).toEqual({ thief: { tile: 2, bag: 50, back: 0 }, from: -1, robbed: [] })
  })

  it('CN-38/AC-05: chạy 10 đến 20 ô, móc 20 CR của mỗi quân trên đường, cả ô hắn dừng; ai có ít hơn thì mất phần đang có', () => {
    const seats = [at('K', 5), at('M', 15), at('S', 38, 7), at('L', 16)]
    const thief = { tile: 5, bag: 50, back: 0 }
    // K đứng cùng ô lúc hắn bắt đầu chạy thì không mất gì; L ở quá chỗ dừng.
    expect(thiefMove(thief, 4, seats, () => 0)).toEqual({ thief: { ...thief, tile: 15, bag: 70 }, from: 5, robbed: [{ id: 'M', amount: 20 }] })
    expect(thiefMove({ ...thief, tile: 30 }, 4, seats, () => 0.99)).toMatchObject({ thief: { tile: 11 }, robbed: [{ id: 'S', amount: 7 }, { id: 'K', amount: 20 }] })
  })

  it('CN-38/AC-06: không dừng ở Đảo Mất Sóng hay ô Bị Tóm', () => {
    for (const from of [0, 20]) expect(thiefMove({ tile: from, bag: 0, back: 0 }, 4, [], () => 0).thief.tile).toBe(from + 11)
  })

  it('CN-38/AC-07: đứng đúng ô thì bắt được, lấy cả bao, hắn vắng 3 vòng; đi ngang thì không', () => {
    const thief = { tile: 12, bag: 130, back: 0 }
    expect(catchThief(thief, 13, 6)).toBeNull()
    expect(catchThief(thief, 12, 6)).toEqual({ bag: 130, thief: { tile: -1, bag: 0, back: 10 } })
    expect(thiefMove({ tile: -1, bag: 0, back: 10 }, 9, [], () => 0).thief.tile).toBe(-1)
    expect(thiefMove({ tile: -1, bag: 0, back: 10 }, 10, [], () => 0).thief.tile).toBe(0)
  })

  it('CN-38/AC-08: vali dạt vào ở các vòng tận cùng 2 và 8, khi trên bờ chưa có cái nào, không trúng ô đang có người', () => {
    expect([1, 3, 5, 7, 10].map((r) => driftAt(r, -1, [], () => 0))).toEqual([-1, -1, -1, -1, -1])
    expect([2, 8, 12, 28].map((r) => driftAt(r, -1, [0, 1], () => 0))).toEqual([2, 2, 2, 2])
    expect(driftAt(8, 14, [], () => 0)).toBe(-1)
  })

  it('CN-38/AC-09: tới hay đi ngang đều nhặt được, đứng trước đó thì không', () => {
    expect([passes(14, 7, 14), passes(14, 7, 8), passes(14, 7, 7), passes(14, 7, 15), passes(3, 6, 38), passes(3, 6, -1)]).toEqual([true, true, false, false, true, false])
  })

  it('CN-38/AC-31: vali có sáu món tiền, Thẻ thông hành, thùng gạch, ổ kiến, Vảy Rồng; hết thẻ, không có ô để xây hay đang giữ vảy thì không ra món đó', () => {
    const all = { pass: true, brick: true, scale: true }
    expect([0, 0.15, 0.33, 0.53, 0.67, 0.77, 0.8, 0.86, 0.93, 0.999].map((x) => openDrift(() => x, all))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    const items = Array.from({ length: 200 }, (_, i) => DRIFTS[openDrift(() => i / 200, { pass: false, brick: false, scale: false })]!)
    expect(items.some((d) => d.gift)).toBe(false)
    expect(items.some((d) => d.amount < 0)).toBe(true)
    const decks = newDecks(() => 0.5)
    const one = takePass(decks)!
    const two = takePass(one.decks)!
    expect([one.card, two.card]).toEqual(['hen-xui-6', 'troi-oi-6'])
    expect([two.decks.henXui.pile.length, two.decks.troiOi.pile.length, takePass(two.decks)]).toEqual([15, 15, null])
  })

  it('CN-38/AC-32: tiền trong vali nhân theo mức thuê của vòng; ổ kiến lúc nào cũng chỉ mất 20', () => {
    expect([12, 32, 38, 42].map((round) => driftAmount(5, round, 0))).toEqual([200, 400, 600, 1000])
    expect([driftAmount(8, 12, 500), driftAmount(8, 42, 500), driftAmount(8, 12, 7)]).toEqual([-20, -20, -7])
    expect(driftAmount(6, 42, 500)).toBe(0)
  })

  it('CN-38/AC-10: bão báo trước ở vòng 13, 23…, chỉ vào cạnh có nhà; giật một cấp của tối đa 2 ô, nhà cao trước', () => {
    const h = { owners: { 1: 'K', 3: 'K', 6: 'M', 21: 'M' }, levels: { 1: 1, 3: 2, 6: 5 } }
    expect([3, 12, 14].map((r) => stormWarning(r, h, () => 0))).toEqual([-1, -1, -1])
    expect([stormWarning(13, h, () => 0.99), stormWarning(23, h, () => 0), stormWarning(13, none, () => 0)]).toEqual([0, 0, -1])
    expect(stormHits(0, h)).toEqual([6, 3])
    expect(stormHits(2, h)).toEqual([])
  })

  it('CN-38/AC-11: vòng tận cùng 7, người ít của nhất (tính cả nhà đất) được dúi một lá cho tiền; hoà thì không ai', () => {
    const h = { owners: { 39: 'K' }, levels: {} }
    expect(poorestAt(7, { K: 100, M: 200 }, h)).toBe('M')
    expect(poorestAt(8, { K: 100, M: 200 }, h)).toBe('')
    expect(poorestAt(17, { K: 200, M: 200 }, none)).toBe('')
    const decks = newDecks(() => 0.5)
    const r = kindCard(decks)
    expect(CARDS[r.card]!.effect.kind).toBe('gain')
    expect(r.decks.henXui.pile).toHaveLength(15)
    expect(r.decks.henXui.used).toEqual([r.card])
  })
})
