import { describe, expect, it } from 'vitest'
import { applyTrade, checkTrade, tradeNet, type TradeAssets, type TradeOffer } from './trade'

const none = { tiles: [], credits: 0, cards: [] }
const base: TradeAssets = {
  owners: { '9': 'kinh', '5': 'muc' },
  credits: { kinh: 200, muc: 100 },
  cards: {},
  active: ['kinh', 'muc'],
}
const offer = (give: Partial<TradeOffer['give']>, get: Partial<TradeOffer['get']> = {}, to = 'muc'): TradeOffer => ({
  from: 'kinh',
  to,
  give: { ...none, ...give },
  get: { ...none, ...get },
})

describe('giao dịch giữa người chơi', () => {
  it('CN-09/AC-01: Kính đưa 09 và 50 CR lấy 05: 09 của Mực, 05 của Kính, 150 / 150', () => {
    const o = offer({ tiles: [9], credits: 50 }, { tiles: [5] })
    expect(checkTrade(o, base)).toEqual({ ok: true })
    const r = applyTrade(o, base)
    expect(r.owners['9']).toBe('muc')
    expect(r.owners['5']).toBe('kinh')
    expect(r.credits).toEqual({ kinh: 150, muc: 150 })
  })

  it('CN-09/AC-02: ô 14 cấp 1 chuyển kèm nhà, không ai trả thêm phí', () => {
    const a = { ...base, owners: { '14': 'kinh' } }
    const o = offer({ tiles: [14] })
    expect(checkTrade(o, a)).toEqual({ ok: true })
    const r = applyTrade(o, a)
    expect(r.owners['14']).toBe('muc')
    expect(r.credits).toEqual({ kinh: 200, muc: 100 })
    // Cấp nhà gắn với ô, giao dịch không trả về cấp mới: nhà ở nguyên chỗ.
    expect(Object.keys(r).sort()).toEqual(['cards', 'credits', 'owners'])
  })

  it('CN-09/AC-04: Thẻ thông hành sang Mực, Kính +20, Mực −20', () => {
    const a = { ...base, cards: { kinh: ['hen-xui-6'], muc: [] } }
    const o = offer({ cards: ['hen-xui-6'] }, { credits: 20 })
    expect(checkTrade(o, a)).toEqual({ ok: true })
    const r = applyTrade(o, a)
    expect(r.cards).toEqual({ kinh: [], muc: ['hen-xui-6'] })
    expect(r.credits).toEqual({ kinh: 220, muc: 80 })
  })

  it('CN-09/AC-05: not-enough-credits / not-owner / no-card', () => {
    const a = { ...base, credits: { kinh: 30, muc: 100 }, owners: { '9': 'kinh' } }
    expect(checkTrade(offer({ credits: 50 }), a)).toEqual({ ok: false, reason: 'not-enough-credits' })
    expect(checkTrade(offer({ tiles: [5] }), a)).toEqual({ ok: false, reason: 'not-owner' })
    expect(checkTrade(offer({ cards: ['hen-xui-6'] }), a)).toEqual({ ok: false, reason: 'no-card' })
    expect(checkTrade(offer({ tiles: [9] }, { credits: 500 }), a)).toEqual({ ok: false, reason: 'not-enough-credits' })
  })

  it('CN-09/AC-06: đề nghị sai dạng thì bad-trade', () => {
    const bad = { ok: false, reason: 'bad-trade' }
    expect(checkTrade(offer({}), base)).toEqual(bad)
    expect(checkTrade(offer({ credits: 10 }, {}, 'kinh'), base)).toEqual(bad)
    expect(checkTrade(offer({ credits: 10 }, {}, 'song'), base)).toEqual(bad)
    expect(checkTrade(offer({ tiles: [9, 9] }), base)).toEqual(bad)
    expect(checkTrade(offer({ credits: -5 }), base)).toEqual(bad)
    expect(checkTrade(offer({ credits: 2.5 }), base)).toEqual(bad)
  })
})

describe('giá từng ô khi giao dịch', () => {
  const lots = { ...base, owners: { '1': 'muc', '14': 'kinh' }, credits: { kinh: 200, muc: 300 } }

  it('CN-34/AC-01: Kính lấy ô 01 (1 nhà) nguyên giá 110: Kính 90, Mực 410, ô 01 của Kính', () => {
    const o = offer({}, { tiles: [1], prices: [110] })
    expect(checkTrade(o, lots)).toEqual({ ok: true })
    const r = applyTrade(o, lots)
    expect(r.credits).toEqual({ kinh: 90, muc: 410 })
    expect(r.owners['1']).toBe('kinh')
  })

  it('CN-34/AC-02: đưa ô 14 giá 260, lấy ô 01 giá 110, thêm 20 CR tiền mặt: Mực bù Kính 130', () => {
    const o = offer({ tiles: [14], prices: [260], credits: 20 }, { tiles: [1], prices: [110] })
    expect(tradeNet(o)).toBe(-130)
    expect(applyTrade(o, lots).credits).toEqual({ kinh: 330, muc: 170 })
  })

  it('CN-34/AC-03: chỉ bên phải bù mới cần đủ tiền, và chỉ cần đủ khoản bù', () => {
    const poor = { ...lots, credits: { kinh: 50, muc: 0 } }
    expect(checkTrade(offer({ tiles: [14], prices: [260] }, { tiles: [1], prices: [300] }), poor)).toEqual({ ok: true })
    expect(checkTrade(offer({}, { tiles: [1], prices: [110] }), poor)).toEqual({ ok: false, reason: 'not-enough-credits' })
    expect(checkTrade(offer({ tiles: [14], prices: [260] }), poor)).toEqual({ ok: false, reason: 'not-enough-credits' })
  })

  it('CN-34/AC-04: số giá lệch số ô, giá âm hay lẻ thì bad-trade; giá 0 là tặng', () => {
    const bad = { ok: false, reason: 'bad-trade' }
    expect(checkTrade(offer({ tiles: [14], prices: [260, 10] }), lots)).toEqual(bad)
    expect(checkTrade(offer({ tiles: [14], prices: [-1] }), lots)).toEqual(bad)
    expect(checkTrade(offer({ tiles: [14], prices: [2.5] }), lots)).toEqual(bad)
    expect(checkTrade(offer({ tiles: [14], prices: [0] }), lots)).toEqual({ ok: true })
  })
})
