import { describe, expect, it } from 'vitest'
import { applyTrade, checkTrade, type TradeAssets, type TradeOffer } from './trade'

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
