import { describe, expect, it } from 'vitest'
import { DECK_IDS, cardEffect, cardKind, draw, newDeck, payFee, returnCard, usePass } from './cards'

/** Giữ nguyên thứ tự khi xáo (Fisher–Yates với j = i). */
const identity = () => 0.999

describe('thẻ sự kiện và phí hạ tầng', () => {
  it('CN-07/AC-01: đứng ô 15 thì trả 100, 1.500 còn 1.400', () => {
    expect(payFee(1500)).toEqual({ credits: 1400, paid: 100 })
  })

  it('CN-07/AC-02: Thư chuyển phát nhanh nhận 80, 1.500 thành 1.580, lá về cuối bộ', () => {
    const { card, deck } = draw({ pile: ['courier-1', 'pass-1'], used: [] }, identity)
    expect(card).toBe('courier-1')
    expect(cardEffect(card, 1500, [])).toMatchObject({ credits: 1580, amount: 80, keep: false })
    expect(returnCard(deck, card)).toEqual({ pile: ['pass-1'], used: ['courier-1'] })
  })

  it('CN-07/AC-03: Bảo trì máy phát với ô cấp 2 và ô cấp 5 thì trả 70, còn 1.430', () => {
    expect(cardEffect('maintenance-1', 1500, [2, 5, 0])).toMatchObject({ credits: 1430, amount: 70, paid: 70 })
  })

  it('CN-07/AC-04: rút Thẻ thông hành thì giữ, CR không đổi, bộ còn 5 lá', () => {
    const pile = ['pass-1', 'courier-1', 'courier-2', 'maintenance-1', 'maintenance-2', 'pass-2']
    const { card, deck } = draw({ pile, used: [] }, identity)
    expect(card).toBe('pass-1')
    expect(cardEffect(card, 1500, [])).toMatchObject({ credits: 1500, keep: true })
    expect(deck.pile).toHaveLength(5)
    expect(deck.pile).not.toContain('pass-1')
  })

  it('CN-07/AC-05: dùng Thẻ thông hành thì không còn giữ, lá về cuối bộ (6 lá)', () => {
    const deck = { pile: ['courier-1', 'courier-2', 'maintenance-1', 'maintenance-2', 'pass-2'], used: [] }
    const r = usePass(['pass-1'], 'pass-1', deck)
    expect(r).toEqual({ ok: true, held: [], deck: { pile: deck.pile, used: ['pass-1'] } })
  })

  it('CN-07/AC-06: bộ mới 6 lá, mỗi lá mẫu 2 bản; rút lần 7 lấy từ lá đã dùng xáo lại', () => {
    let deck = newDeck(Math.random)
    expect([...deck.pile].sort()).toEqual([...DECK_IDS].sort())
    for (const kind of ['courier', 'maintenance', 'pass']) {
      expect(deck.pile.filter((id) => cardKind(id) === kind)).toHaveLength(2)
    }
    for (let i = 0; i < 6; i++) {
      const r = draw(deck, Math.random)
      deck = returnCard(r.deck, r.card)
    }
    expect(deck.pile).toHaveLength(0)
    const seventh = draw(deck, Math.random)
    expect(DECK_IDS).toContain(seventh.card)
    expect(seventh.deck.pile).toHaveLength(5)
    expect(seventh.deck.used).toHaveLength(0)
  })
})
