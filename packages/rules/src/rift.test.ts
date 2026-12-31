import { describe, expect, it } from 'vitest'
import { BOARD, advance, pathOf, stepsTo } from './board'
import { CARDS, cardMove } from './cards'
import { passes, thiefMove } from './happenings'
import { RIFTS, canRide, floodAt, isFlooded, mawAt, pieceAt, pieceTiles, pushedBack, riftOf, riftTargets, sinkHits, sinksAt, tileAt, treasureAt, whirlTo } from './rift'
import { rollWhileLost } from './signal'
import { takeRoll } from './turn'

const seat = (position: number) => ({ position, credits: 1000, doubles: 0 })

describe('Đảo vỡ bốn', () => {
  it('CN-39/AC-01: vỡ rồi thì bàn 48 ô, mỗi khe hai ô sau ô 5, 15, 25, 35, ô cũ giữ mã', () => {
    const path = pathOf('broken')
    expect(path).toHaveLength(48)
    expect(new Set(path).size).toBe(48)
    expect(path.filter((id) => id < 40)).toEqual(pathOf())
    expect([5, 15, 25, 35].map((id) => path.slice(path.indexOf(id) + 1, path.indexOf(id) + 4))).toEqual([[40, 41, 6], [42, 43, 16], [44, 45, 26], [46, 47, 36]])
    expect(RIFTS.map((t) => t.power)).toEqual(['scale', 'whirl', 'treasure', 'maw', 'breath', 'swap', 'pearl', 'ride'])
    expect([riftOf(39), riftOf(40)?.name, tileAt(47)?.name, tileAt(68), tileAt(0)]).toEqual([undefined, 'Vảy Rồng', 'Cưỡi Rồng', undefined, BOARD[0]])
  })

  it('CN-39/AC-02: tung trên bàn vỡ thì đi qua ô khe; chưa vỡ thì như cũ; qua ô 00 vẫn có lương', () => {
    expect([takeRoll(seat(4), [1, 2]).position, takeRoll(seat(4), [1, 2], 'broken').position]).toEqual([7, 41])
    expect(takeRoll(seat(39), [1, 2], 'broken')).toMatchObject({ position: 2, credits: 1250, passedSalary: true })
    expect(takeRoll(seat(28), [1, 1], 'broken')).toMatchObject({ position: 10, reason: 'transfer' })
    expect(rollWhileLost({ position: 10, credits: 500, tries: 0 }, [4, 4], 'broken').position).toBe(16)
    expect([stepsTo(5, 6), stepsTo(5, 6, 'broken'), stepsTo(47, 0, 'broken')]).toEqual([1, 3, 5])
  })

  it('CN-39/AC-03: lá đi, lùi, tới bến kế và trộm, vali đều tính theo đường đi của bàn vỡ', () => {
    expect(CARDS['hen-xui-8']!.effect.kind).toBe('station')
    expect([cardMove('hen-xui-8', 42, 'broken')?.position, cardMove('hen-xui-8', 15, 'broken')?.position, cardMove('hen-xui-8', 36)?.position]).toEqual([25, 25, 5])
    expect([cardMove('troi-oi-7', 6, 'broken')?.position, cardMove('troi-oi-7', 6)?.position, cardMove('troi-oi-7', 2)?.position]).toEqual([5, 3, 39])
    expect(cardMove('hen-xui-9', 45, 'broken')).toEqual({ position: 20, passedSalary: true })
    expect([passes(6, 3, 41, 'broken'), passes(6, 2, 40, 'broken')]).toEqual([true, false])
    const r = thiefMove({ tile: 4, bag: 50, back: 0 }, 22, [{ id: 'a', position: 41, credits: 100 }], () => 0, 'broken')
    expect([r.thief.tile, r.robbed]).toEqual([12, [{ id: 'a', amount: 20 }]])
  })

  it('CN-39/AC-04: chìm ở vòng 21, một lần; ván đã quá vòng 21 thì chìm lần sang vòng kế', () => {
    expect([sinksAt(20, ''), sinksAt(21, ''), sinksAt(21, 'broken'), sinksAt(33, '')]).toEqual([false, true, false, true])
  })

  it('CN-39/AC-05: đảo chìm thì nhà cao nhất của mỗi người mất một cấp', () => {
    const h = { owners: { 1: 'a', 3: 'a', 6: 'b', 8: 'b' }, levels: { 1: 2, 3: 4, 6: 5, 8: 5 } }
    expect(sinkHits(['a', 'b', 'c'], h)).toEqual([{ seat: 'a', tile: 3 }, { seat: 'b', tile: 6 }])
  })

  it('CN-39/AC-06: sóng đẩy người ở khe lùi ba ô, luôn về đất liền', () => {
    expect(RIFTS.map((t) => pushedBack(t.id))).toEqual([3, 4, 13, 14, 23, 24, 33, 34])
  })

  it('CN-39/AC-07: Kho Báu cho 100 và Miệng Rồng đòi 80, nhân như tiền thuê', () => {
    expect([21, 30, 35, 40].map(treasureAt)).toEqual([100, 200, 300, 500])
    expect([21, 30, 35, 40].map(mawAt)).toEqual([80, 160, 240, 400])
  })

  it('CN-39/AC-08: Xoáy Nước không cuốn ra ô 10, 30; Cưỡi Rồng tới mọi ô trừ chỗ đang đứng và ô 30', () => {
    const got = new Set(Array.from({ length: 38 }, (_, i) => whirlTo(() => i / 38)))
    expect(got.size).toBe(38)
    expect([got.has(10), got.has(30)]).toEqual([false, false])
    expect([0, 10, 30, 42, 47, 48, -1].map((t) => canRide(47, t))).toEqual([true, true, false, true, false, false, false])
  })

  it('CN-39/AC-25: nước dâng từ vòng 40 tới 59, mỗi lần một mảnh khác; ô khe không bao giờ ngập', () => {
    expect([39, 40, 59, 60].map((round) => floodAt(round, -1, () => 0))).toEqual([-1, 0, 0, -1])
    for (const was of [0, 1, 2, 3]) expect(new Set([0, 0.4, 0.9].map((x) => floodAt(45, was, () => x)))).toEqual(new Set([0, 1, 2, 3].filter((p) => p !== was)))
    expect(pieceTiles(0)).toEqual([36, 37, 38, 39, 0, 1, 2, 3, 4, 5])
    expect([0, 1, 2, 3].flatMap(pieceTiles).toSorted((a, b) => a - b)).toEqual(BOARD.map((t) => t.id))
    expect([5, 6, 15, 16, 25, 26, 35, 36, 40, 47].map(pieceAt)).toEqual([0, 1, 1, 2, 2, 3, 3, 0, -1, -1])
    expect([isFlooded(36, 0), isFlooded(6, 0), isFlooded(41, 0), isFlooded(41, -1)]).toEqual([true, false, false, false])
  })

  it('CN-39/AC-09: Hơi Rồng, Đổi Thuyền không chọn được mình và người ở Đảo Mất Sóng', () => {
    expect(riftTargets('a', [{ id: 'a', signalLost: false }, { id: 'b', signalLost: true }, { id: 'c', signalLost: false }])).toEqual(['c'])
  })
})
