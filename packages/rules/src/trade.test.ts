import { describe, expect, it } from 'vitest'
import { applyTrade, checkTrade, type TradeAssets, type TradeOffer } from './trade'

const none = { tiles: [], credits: 0, cards: [] }
const base: TradeAssets = {
  owners: { '8': 'kinh', '6': 'muc' },
  levels: {},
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
  it('CN-09/AC-01: Kính đưa 08 và 50 CR lấy 06: 08 của Mực, 06 của Kính, 150 / 150', () => {
    const o = offer({ tiles: [8], credits: 50 }, { tiles: [6] })
    expect(checkTrade(o, base)).toEqual({ ok: true })
    const r = applyTrade(o, base)
    expect(r.owners['8']).toBe('muc')
    expect(r.owners['6']).toBe('kinh')
    expect(r.credits).toEqual({ kinh: 150, muc: 150 })
  })

  it('CN-09/AC-02: lô thuộc khu còn công trình thì has-buildings', () => {
    const a = { ...base, owners: { '5': 'kinh', '7': 'kinh', '8': 'kinh', '6': 'muc' }, levels: { '5': 1 } }
    expect(checkTrade(offer({ tiles: [7] }), a)).toEqual({ ok: false, reason: 'has-buildings' })
    const b = { ...base, owners: { '5': 'muc', '7': 'muc', '8': 'muc', '6': 'kinh' }, levels: { '5': 1 } }
    expect(checkTrade(offer({ tiles: [6] }, { tiles: [8] }), b)).toEqual({ ok: false, reason: 'has-buildings' })
  })

  it('CN-09/AC-03: lô thế chấp chuyển vẫn thế chấp, không phí', () => {
    const mortgaged = { '8': true }
    const o = offer({ tiles: [8] })
    expect(checkTrade(o, base)).toEqual({ ok: true })
    const r = applyTrade(o, base)
    expect(r.owners['8']).toBe('muc')
    expect(r.credits).toEqual({ kinh: 200, muc: 100 })
    expect(mortgaged).toEqual({ '8': true })
  })

  it('CN-09/AC-04: Thẻ thông hành sang Mực, Kính +20, Mực −20', () => {
    const a = { ...base, cards: { kinh: ['pass-1'], muc: [] } }
    const o = offer({ cards: ['pass-1'] }, { credits: 20 })
    expect(checkTrade(o, a)).toEqual({ ok: true })
    const r = applyTrade(o, a)
    expect(r.cards).toEqual({ kinh: [], muc: ['pass-1'] })
    expect(r.credits).toEqual({ kinh: 220, muc: 80 })
  })

  it('CN-09/AC-05: not-enough-credits / not-owner / no-card', () => {
    const a = { ...base, credits: { kinh: 30, muc: 100 }, owners: { '8': 'kinh' } }
    expect(checkTrade(offer({ credits: 50 }), a)).toEqual({ ok: false, reason: 'not-enough-credits' })
    expect(checkTrade(offer({ tiles: [6] }), a)).toEqual({ ok: false, reason: 'not-owner' })
    expect(checkTrade(offer({ cards: ['pass-1'] }), a)).toEqual({ ok: false, reason: 'no-card' })
    expect(checkTrade(offer({ tiles: [8] }, { credits: 500 }), a)).toEqual({ ok: false, reason: 'not-enough-credits' })
  })

  it('CN-09/AC-06: đề nghị sai dạng thì bad-trade', () => {
    const bad = { ok: false, reason: 'bad-trade' }
    expect(checkTrade(offer({}), base)).toEqual(bad)
    expect(checkTrade(offer({ credits: 10 }, {}, 'kinh'), base)).toEqual(bad)
    expect(checkTrade(offer({ credits: 10 }, {}, 'song'), base)).toEqual(bad)
    expect(checkTrade(offer({ tiles: [8, 8] }), base)).toEqual(bad)
    expect(checkTrade(offer({ credits: -5 }), base)).toEqual(bad)
    expect(checkTrade(offer({ credits: 2.5 }), base)).toEqual(bad)
  })
})
