import { describe, expect, it } from 'vitest'
import { BOARD } from './board'
import { CARDS, cardAmount, drawCard, newDecks, returnCard, usePass, type Deck } from './cards'

/** Giữ nguyên thứ tự khi xáo (Fisher–Yates với j = i). */
const identity = () => 0.999
const stack = (top: string[]): Deck => ({ pile: top, used: [] })
const fee = (tile: number) => {
  const t = BOARD[tile]!
  return t.kind === 'fee' ? t.amount : 0
}

describe('hai bộ thẻ và ô mất tiền', () => {
  it('CN-07/AC-01: ô 04 trả 200, 2.000 còn 1.800; ô 38 trả 100, còn 1.900', () => {
    expect([2000 - fee(4), 2000 - fee(38)]).toEqual([1800, 1900])
  })

  it('CN-07/AC-02: Trúng số nhận 100, lá về cuối bộ Hên Xui', () => {
    const decks = { henXui: stack(['hen-xui-1', 'hen-xui-2']), troiOi: stack(['troi-oi-1']) }
    const r = drawCard(decks, 'hen-xui', identity)
    expect(CARDS[r.card]!.name).toBe('Trúng số giải khuyến khích')
    expect(2000 + cardAmount(r.card, [])).toBe(2100)
    expect(returnCard(r.decks, r.card)).toEqual({ henXui: { pile: ['hen-xui-2'], used: ['hen-xui-1'] }, troiOi: decks.troiOi })
  })

  it('CN-07/AC-03: Nhà dột với ô cấp 2 và ô cấp 5 thì trả 70, 2.000 còn 1.930', () => {
    expect(CARDS['troi-oi-4']!.name).toBe('Nhà dột đúng mùa mưa')
    expect(2000 - cardAmount('troi-oi-4', [2, 5, 0])).toBe(1930)
  })

  it('CN-07/AC-04: rút Thẻ thông hành thì giữ, bộ Hên Xui còn 5 lá, Trời Ơi vẫn 6', () => {
    const decks = newDecks(identity)
    decks.henXui.pile = ['hen-xui-6', ...decks.henXui.pile.filter((c) => c !== 'hen-xui-6')]
    const r = drawCard(decks, 'hen-xui', identity)
    expect(CARDS[r.card]).toMatchObject({ name: 'Thẻ thông hành', effect: { kind: 'keep' } })
    expect(cardAmount(r.card, [])).toBe(0)
    expect([r.decks.henXui.pile.length, r.decks.troiOi.pile.length]).toEqual([5, 6])
  })

  it('CN-07/AC-05: dùng Thẻ thông hành thì lá về cuối bộ Hên Xui, đủ 6 lá', () => {
    const decks = newDecks(identity)
    decks.henXui.pile = decks.henXui.pile.filter((c) => c !== 'hen-xui-6')
    const r = usePass(['hen-xui-6'], 'hen-xui-6', decks)
    expect(r).toMatchObject({ ok: true, held: [] })
    const deck = r.ok ? r.decks.henXui : decks.henXui
    expect(deck.used).toEqual(['hen-xui-6'])
    expect(deck.pile).toHaveLength(5)
  })

  it('CN-07/AC-06: mỗi bộ 6 lá khác mã đúng bảng; lần 7 lấy từ lá đã dùng của chính bộ đó, xáo lại', () => {
    // Tên và tác dụng chép từ bảng ở mục 4.1 của spec.
    const table = {
      'hen-xui': ['Trúng số giải khuyến khích 100', 'App hoàn tiền 50', 'Sếp thưởng nóng 150', 'Mừng tuổi muộn 80', 'Xe ôm quen đường home', 'Thẻ thông hành keep'],
      'troi-oi': ['Vượt đèn đỏ -100', 'Đám cưới người yêu cũ -80', 'Rớt điện thoại xuống hồ -50', 'Nhà dột đúng mùa mưa repair', 'Quên đóng cước lost', 'Thẻ thông hành keep'],
    }
    const label = (id: string) => {
      const { name, effect: e } = CARDS[id]!
      return `${name} ${e.kind === 'gain' ? e.amount : e.kind === 'pay' ? -e.amount : e.kind}`
    }
    for (const id of ['hen-xui', 'troi-oi'] as const) {
      let decks = newDecks(Math.random)
      const other = id === 'hen-xui' ? 'troiOi' : 'henXui'
      const before = decks[other]
      const seen: string[] = []
      for (let i = 0; i < 6; i++) {
        const r = drawCard(decks, id, Math.random)
        seen.push(r.card)
        decks = returnCard(r.decks, r.card)
      }
      expect(seen.map(label).sort()).toEqual([...table[id]].sort())
      const seventh = drawCard(decks, id, Math.random)
      expect(seen).toContain(seventh.card)
      const deck = seventh.decks[id === 'hen-xui' ? 'henXui' : 'troiOi']
      expect([deck.pile.length, deck.used.length]).toEqual([5, 0])
      expect(seventh.decks[other]).toEqual(before)
    }
  })
})
