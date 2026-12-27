import { describe, expect, it } from 'vitest'
import { botMove, canUseBot } from './bot'
import { checkSales, liquidationValue, type Holdings } from './debt'

const empty: Holdings = { owners: {}, levels: {} }
type Input = Parameters<typeof botMove>[0]
const at = (step: Input['step'], more: Partial<Input> = {}) =>
  botMove({ seat: 'm', turn: 'm', step, shortfall: 0, holdings: empty, round: 1, ...more })

describe('bot thay tạm', () => {
  it('CN-13/AC-01: bot tung, bỏ qua, để sau, thôi, chọn lá đầu, đi theo cai ngục, kết thúc lượt; lượt người khác thì không làm gì', () => {
    expect(at('roll')).toEqual({ type: 'roll' })
    expect(at('buy')).toEqual({ type: 'decline' })
    expect(at('build')).toEqual({ type: 'skipBuild' })
    expect(at('takeover')).toEqual({ type: 'declineTakeOver' })
    expect(at('card')).toEqual({ type: 'pickCard', index: 0 })
    expect(at('arrest')).toEqual({ type: 'goJail' })
    expect(at('end')).toEqual({ type: 'endTurn' })
    for (const step of ['roll', 'buy', 'build', 'takeover', 'festival', 'card', 'arrest', 'end', 'debt'] as const) expect(at(step, { turn: 'k' })).toBeNull()
  })

  it('CN-13/AC-02: bán món rẻ nhất đủ bù, không có thì món nhiều tiền nhất trước', () => {
    const holdings: Holdings = { owners: { 1: 'm', 9: 'm', 21: 'm', 39: 'k' }, levels: {} }
    expect(at('debt', { shortfall: 50, holdings })).toEqual({ type: 'payDebt', sales: [{ tile: 9, levels: 0, land: true }] })
    const big = at('debt', { shortfall: 150, holdings })
    expect(big?.type === 'payDebt' && big.sales[0]).toEqual({ tile: 21, levels: 0, land: true })
  })

  it('CN-13/AC-03: bán nhà trước, còn thiếu mới bán đất; luôn đủ trả khi giá trị thanh lý đủ', () => {
    const h: Holdings = { owners: { 1: 'm', 3: 'm', 14: 'm' }, levels: { 1: 2, 3: 1, 14: 3 } }
    const all = liquidationValue('m', 0, h.owners, h.levels, 1)
    for (let debt = 1; debt <= all; debt++) {
      const move = at('debt', { shortfall: debt, holdings: h })
      if (move?.type !== 'payDebt') throw new Error('bot hết cách khi chưa đủ tiền')
      const r = checkSales(move.sales, 'm', h, 1)
      expect(r.ok && r.raised).toBeGreaterThanOrEqual(debt)
      // Nhà bán hết được 300 CR (3 × 35 + 3 × 65): trong mức đó thì không mất đất.
      if (debt <= 300) expect(move.sales.some((s) => s.land)).toBe(false)
    }
  })

  it('CN-13/AC-04: chỉ bật bot cho người đã vắng quá hạn và chưa có bot', () => {
    expect(canUseBot({ absent: true, bankrupt: false, bot: false })).toEqual({ ok: true })
    expect(canUseBot({ absent: false, bankrupt: false, bot: false })).toEqual({ ok: false, reason: 'not-absent' })
    expect(canUseBot({ absent: false, bankrupt: true, bot: false })).toEqual({ ok: false, reason: 'bankrupt' })
    expect(canUseBot({ absent: true, bankrupt: false, bot: true })).toEqual({ ok: false, reason: 'already-bot' })
  })
})
