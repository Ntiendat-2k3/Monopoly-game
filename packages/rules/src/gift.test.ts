import { describe, expect, it } from 'vitest'
import { checkGift } from './gift'

describe('Lì xì', () => {
  const table = { active: ['K', 'M'], credits: 100, debtor: '' }
  const gift = { from: 'K', to: 'M', amount: 50, line: 0 }
  it('CN-36/AC-03: đúng mức, đúng người, đủ tiền thì được; đang thiếu nợ thì không cho ai được', () => {
    expect(checkGift(gift, table)).toEqual({ ok: true })
    for (const bad of [{ amount: 55 }, { amount: -50 }, { to: 'K' }, { to: 'S' }, { line: 4 }, { line: -1 }]) expect(checkGift({ ...gift, ...bad }, table)).toEqual({ ok: false, reason: 'bad-gift' })
    expect(checkGift({ ...gift, amount: 200 }, table)).toEqual({ ok: false, reason: 'not-enough-credits' })
    expect(checkGift(gift, { ...table, debtor: 'K' })).toEqual({ ok: false, reason: 'in-debt' })
    expect(checkGift(gift, { ...table, debtor: 'M' })).toEqual({ ok: true })
  })
})
