import { describe, expect, it } from 'vitest'
import { BOARD } from './board'
import { CARDS, cardAmount, cardMove, newDecks, pickCard, pointCard, returnCard, usePass, type Deck } from './cards'

/** Giữ nguyên thứ tự khi xáo (Fisher–Yates với j = i). */
const identity = () => 0.999
const stack = (top: string[]): Deck => ({ pile: top, used: [] })
const fee = (tile: number) => {
  const t = BOARD[tile]!
  return t.kind === 'fee' ? t.amount : 0
}

describe('hai bộ thẻ và ô mất tiền', () => {
  it('CN-07/AC-01: ô 04 trả 100, 2.000 còn 1.900; ô 38 trả 50, còn 1.950', () => {
    expect([2000 - fee(4), 2000 - fee(38)]).toEqual([1900, 1950])
  })

  it('CN-07/AC-02: Trúng số nhận 200, lá về cuối bộ Hên Xui', () => {
    const decks = { henXui: stack(['hen-xui-1', 'hen-xui-2']), troiOi: stack(['troi-oi-1']) }
    const r = pickCard(decks, 'hen-xui', 0, identity)
    expect(CARDS[r.card]!.name).toBe('Trúng số giải khuyến khích')
    expect(2000 + cardAmount(r.card, [])).toBe(2200)
    expect(returnCard(r.decks, r.card)).toEqual({ henXui: { pile: ['hen-xui-2'], used: ['hen-xui-1'] }, troiOi: decks.troiOi })
  })

  it('CN-07/AC-03: Nhà dột với ô cấp 2 và ô cấp 5 thì trả 140, 2.000 còn 1.860', () => {
    expect(CARDS['troi-oi-4']!.name).toBe('Nhà dột đúng mùa mưa')
    expect(2000 - cardAmount('troi-oi-4', [2, 5, 0])).toBe(1860)
  })

  it('CN-07/AC-04: rút Thẻ thông hành thì giữ, bộ Hên Xui còn 15 lá, Trời Ơi vẫn 16', () => {
    const decks = newDecks(identity)
    decks.henXui.pile = ['hen-xui-6', ...decks.henXui.pile.filter((c) => c !== 'hen-xui-6')]
    const r = pickCard(decks, 'hen-xui', 0, identity)
    expect(CARDS[r.card]).toMatchObject({ name: 'Thẻ thông hành', effect: { kind: 'keep' } })
    expect(cardAmount(r.card, [])).toBe(0)
    expect([r.decks.henXui.pile.length, r.decks.troiOi.pile.length]).toEqual([15, 16])
  })

  it('CN-07/AC-05: dùng Thẻ thông hành thì lá về cuối bộ Hên Xui, đủ 16 lá', () => {
    const decks = newDecks(identity)
    decks.henXui.pile = decks.henXui.pile.filter((c) => c !== 'hen-xui-6')
    const r = usePass(['hen-xui-6'], 'hen-xui-6', decks)
    expect(r).toMatchObject({ ok: true, held: [] })
    const deck = r.ok ? r.decks.henXui : decks.henXui
    expect(deck.used).toEqual(['hen-xui-6'])
    expect(deck.pile).toHaveLength(15)
  })

  it('CN-07/AC-06: mỗi bộ 16 lá khác mã đúng bảng; còn dưới 4 lá thì lấy thêm lá đã dùng của chính bộ đó', () => {
    // Tên và tác dụng chép từ bảng ở mục 4.1, 4.2 của spec.
    const table = {
      'hen-xui': [
        'Trúng số giải khuyến khích gain 200', 'App hoàn tiền gain 100', 'Sếp thưởng nóng gain 300', 'Mừng tuổi muộn gain 160', 'Xe ôm quen đường move 0', 'Thẻ thông hành keep',
        'Sinh nhật bất ngờ collect 60', 'Bắt kịp chuyến xe station', 'Vé mời hội chợ move 20', 'Nóc nhà gọi về move 37', 'Bố vợ cho thợ raise', 'Thanh lý đồ cũ gain 240', 'Hụi tới lượt gain 400', 'Gây quỹ gì đó collect 100',
        'Đòi nợ giùm pick take 150', 'Mách tổ dân phố pick fine 150',
      ],
      'troi-oi': [
        'Vượt đèn đỏ pay 200', 'Đám cưới người yêu cũ pay 160', 'Rớt điện thoại xuống hồ pay 100', 'Nhà dột đúng mùa mưa repair 40 100', 'Quên đóng cước lost', 'Thẻ thông hành keep',
        'Quên đồ ở nhà back 3', 'Khao cả bàn share 80', 'Thuế thu nhập percent 20', 'Bão về ban đêm collapse', 'Bị rủ đi check-in move 18', 'Đau răng pay 140', 'Chốt đơn lúc 2 giờ sáng pay 240', 'Bạn bè hỏi vay share 50',
        'Rủ đi nhậu pick split 200', 'Thua kèo pick give 150',
      ],
    }
    const label = (id: string) => [CARDS[id]!.name, ...Object.values(CARDS[id]!.effect)].join(' ')
    for (const id of ['hen-xui', 'troi-oi'] as const) {
      let decks = newDecks(Math.random)
      const mine = id === 'hen-xui' ? 'henXui' : 'troiOi'
      const other = id === 'hen-xui' ? 'troiOi' : 'henXui'
      const before = decks[other]
      expect([...decks[mine].pile].map(label).sort()).toEqual([...table[id]].sort())
      const seen: string[] = []
      while (decks[mine].pile.length >= 4) {
        const r = pickCard(decks, id, seen.length % 4, Math.random)
        seen.push(r.card)
        decks = returnCard(r.decks, r.card)
      }
      expect([new Set(seen).size, seen.length]).toEqual([13, 13])
      const next = pickCard(decks, id, 3, Math.random)
      expect(new Set(next.offer).size).toBe(4)
      expect(next.offer.slice(0, 3)).toEqual(decks[mine].pile)
      expect(seen).toContain(next.card)
      expect([next.decks[mine].pile.length, next.decks[mine].used.length]).toEqual([15, 0])
      expect(next.decks[other]).toEqual(before)
    }
  })

  it('CN-07/AC-23: lá đưa quân tới đúng ô, đi tới qua ô 00 mới có lương', () => {
    const to = (card: string, from: number) => cardMove(card, from)
    const [bus, fair, home, photo, back] = ['hen-xui-8', 'hen-xui-9', 'hen-xui-10', 'troi-oi-11', 'troi-oi-7']
    expect([2, 17, 33].map((from) => to(bus!, from)?.position)).toEqual([5, 25, 35])
    expect(to(fair!, 33)).toEqual({ position: 20, passedSalary: true })
    expect(to(fair!, 17)).toEqual({ position: 20, passedSalary: false })
    expect(to(home!, 33)).toEqual({ position: 37, passedSalary: false })
    expect(to(photo!, 36)).toEqual({ position: 18, passedSalary: true })
    expect(to(back!, 36)).toEqual({ position: 33, passedSalary: false })
    expect(to('hen-xui-1', 2)).toBeNull()
  })

  it('CN-07/AC-26: Thuế thu nhập lấy 20% số CR đang có, làm tròn xuống', () => {
    expect(CARDS['troi-oi-9']!.name).toBe('Thuế thu nhập')
    expect(1255 - cardAmount('troi-oi-9', [], 1255)).toBe(1004)
  })

  it('CN-36/AC-01: lá chỉ mặt lấy tiền đúng người bị chọn; hoá đơn chia đôi; không đủ thì đưa hết phần đang có', () => {
    const credits = { K: 500, M: 80, S: 500 }
    expect(pointCard('hen-xui-15', 'K', 'S', credits)).toEqual([{ from: 'S', to: 'K', amount: 150 }])
    expect(pointCard('hen-xui-15', 'K', 'M', credits)).toEqual([{ from: 'M', to: 'K', amount: 80 }])
    expect(pointCard('hen-xui-16', 'K', 'S', credits)).toEqual([{ from: 'S', to: '', amount: 150 }])
    expect(pointCard('troi-oi-15', 'K', 'M', credits)).toEqual([{ from: 'K', to: '', amount: 100 }, { from: 'M', to: '', amount: 80 }])
    expect(pointCard('troi-oi-16', 'K', 'M', credits)).toEqual([{ from: 'K', to: 'M', amount: 150 }])
    expect(pointCard('hen-xui-15', 'K', 'M', { K: 500, M: 0 })).toEqual([])
    expect(pointCard('hen-xui-1', 'K', 'M', credits)).toEqual([])
  })
})
