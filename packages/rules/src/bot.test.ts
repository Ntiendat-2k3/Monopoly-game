import { describe, expect, it } from 'vitest'
import { botMove, canUseBot } from './bot'
import { BANK_HOTELS, BANK_HOUSES } from './board'
import { checkMortgage, checkSell, liquidationValue, type Holdings } from './debt'

const empty: Holdings = { owners: {}, levels: {}, mortgaged: {}, bank: { houses: BANK_HOUSES, hotels: BANK_HOTELS } }
const at = (step: 'roll' | 'buy' | 'auction' | 'end' | 'debt', more: Partial<Parameters<typeof botMove>[0]> = {}) =>
  botMove({ seat: 'm', turn: 'm', step, bidding: false, shortfall: 0, holdings: empty, ...more })

describe('CN-13 bot thay tạm', () => {
  it('CN-13/AC-01: bot tung, từ chối mua, kết thúc lượt; lượt người khác thì không làm gì', () => {
    expect(at('roll')).toEqual({ type: 'roll' })
    expect(at('buy')).toEqual({ type: 'decline' })
    expect(at('end')).toEqual({ type: 'endTurn' })
    for (const step of ['roll', 'buy', 'end', 'debt'] as const) expect(at(step, { turn: 'k' })).toBeNull()
  })

  it('CN-13/AC-02: trả nợ bằng cách thế chấp món rẻ nhất đủ bù, không có thì món nhiều tiền nhất', () => {
    const holdings = { ...empty, owners: { 2: 'm', 8: 'm', 21: 'm', 23: 'k' } }
    expect(at('debt', { shortfall: 40, holdings })).toEqual({ type: 'mortgage', tile: 8 })
    expect(at('debt', { shortfall: 150, holdings })).toEqual({ type: 'mortgage', tile: 21 })
  })

  it('CN-13/AC-03: hết lô thế chấp được thì bán công trình đều theo khu, luôn đủ trả khi thanh lý đủ', () => {
    const h: Holdings = {
      owners: { 1: 'm', 2: 'm', 4: 'm' },
      levels: { 1: 2, 2: 2, 4: 3 },
      mortgaged: {},
      bank: { houses: BANK_HOUSES - 7, hotels: BANK_HOTELS },
    }
    // Nợ đúng bằng giá trị thanh lý: bot phải bán và thế chấp tới món cuối.
    const debt = liquidationValue('m', 0, h.owners, h.levels, h.mortgaged)
    const done: string[] = []
    let credits = 0
    while (credits < debt) {
      const move = at('debt', { shortfall: debt - credits, holdings: h })
      if (move?.type === 'sellBuilding') {
        const r = checkSell(move.tile, 'm', h.owners, h.levels, h.bank)
        if (!r.ok) throw new Error(r.reason)
        credits += r.refund
        h.levels[move.tile] = r.level
        h.bank = r.bank
      } else if (move?.type === 'mortgage') {
        const r = checkMortgage(move.tile, 'm', h.owners, h.levels, h.mortgaged)
        if (!r.ok) throw new Error(r.reason)
        credits += r.value
        h.mortgaged[move.tile] = true
      } else throw new Error('bot hết cách khi chưa đủ tiền')
      done.push(move.type)
    }
    expect(credits).toBe(debt)
    expect(done).toEqual([...Array(7).fill('sellBuilding'), ...Array(3).fill('mortgage')])
  })

  it('CN-13/AC-04: chỉ bật bot cho người đã vắng quá hạn và chưa có bot', () => {
    expect(canUseBot({ absent: true, bankrupt: false, bot: false })).toEqual({ ok: true })
    expect(canUseBot({ absent: false, bankrupt: false, bot: false })).toEqual({ ok: false, reason: 'not-absent' })
    expect(canUseBot({ absent: false, bankrupt: true, bot: false })).toEqual({ ok: false, reason: 'bankrupt' })
    expect(canUseBot({ absent: true, bankrupt: false, bot: true })).toEqual({ ok: false, reason: 'already-bot' })
  })
})
