import { describe, expect, it } from 'vitest'
import { bankLimit, checkLoan, dueLoan, freeHoldings, loansAfterExit, loansDueSoon, loanTotal, type Loan } from './loan'

const loan = (l: Partial<Loan> = {}): Loan => ({ id: 'l1', lender: 'M', borrower: 'K', amount: 240, due: 9, tile: -1, extended: false, ...l })
const world = (over: Partial<Parameters<typeof checkLoan>[1]> = {}) => ({ holdings: { owners: { 39: 'K', 37: 'K', 1: 'M' }, levels: {} }, loans: [] as Loan[], lenderCredits: 1000, active: ['K', 'M'], round: 1, ...over })
const terms = { lender: 'M', borrower: 'K', amount: 200, rate: 20, term: 5, tile: -1 }

describe('CN-35 vay', () => {
  it('CN-35/AC-01: vay 200 lãi 20% thì trả 240; lãi lẻ làm tròn lên', () => {
    expect([loanTotal(200, 20), loanTotal(200, 0), loanTotal(30, 50), loanTotal(110, 10)]).toEqual([240, 200, 45, 121])
  })

  it.each([
    ['không phải bội của 10', { amount: 205 }, 'bad-loan'],
    ['lãi 60%', { rate: 60 }, 'bad-loan'],
    ['hạn 4 vòng', { term: 4 }, 'bad-loan'],
    ['vay chính mình', { lender: 'K' }, 'bad-loan'],
    ['người cho vay không đủ tiền', { amount: 1010 }, 'not-enough-credits'],
    ['ô làm tin của người khác', { tile: 1 }, 'not-owner'],
  ])('CN-35/AC-02: %s thì bị từ chối', (_name, over, reason) => {
    expect(checkLoan({ ...terms, ...over }, world())).toEqual({ ok: false, reason })
  })

  it('CN-35/AC-02: ô đã làm tin cho khoản khác thì không dùng lại được', () => {
    expect(checkLoan({ ...terms, tile: 39 }, world())).toEqual({ ok: true })
    expect(checkLoan({ ...terms, tile: 39 }, world({ loans: [loan({ tile: 39 })] }))).toEqual({ ok: false, reason: 'tile-pledged' })
  })

  it('CN-35/AC-03: ngân hàng cho vay nửa giá trị nhà đất, không quá 500, mỗi người một khoản', () => {
    const one = { owners: { 1: 'K' }, levels: {} }
    const price = bankLimit('K', one, [], 1)
    expect(price).toBe(30)
    expect(bankLimit('K', { owners: { 39: 'K', 37: 'K', 34: 'K', 32: 'K', 31: 'K' }, levels: { 39: 4 } }, [], 1)).toBe(500)
    expect(bankLimit('K', one, [loan({ tile: 1 })], 1)).toBe(0)
    expect(bankLimit('K', one, [loan({ lender: '' })], 1)).toBe(0)
    const bank = { ...terms, lender: '', amount: 30, rate: 20, term: 5 }
    expect(checkLoan(bank, world({ holdings: one }))).toEqual({ ok: true })
    expect(checkLoan({ ...bank, amount: 40 }, world({ holdings: one }))).toEqual({ ok: false, reason: 'bank-limit' })
    expect(checkLoan({ ...bank, rate: 0 }, world({ holdings: one }))).toEqual({ ok: false, reason: 'bad-loan' })
  })

  it('CN-35/AC-27: trần ngân hàng tăng theo tiền thuê, vẫn không quá nửa giá trị nhà đất', () => {
    const rich = { owners: { 39: 'K', 37: 'K', 34: 'K', 32: 'K', 31: 'K' }, levels: { 39: 5, 37: 5, 34: 5, 32: 5, 31: 5 } }
    expect([29, 30, 35, 40].map((round) => bankLimit('K', rich, [], round))).toEqual([500, 1000, 1500, 2500])
    expect(bankLimit('K', { owners: { 1: 'K' }, levels: {} }, [], 40)).toBe(30)
    const bank = { ...terms, lender: '', amount: 510 }
    expect([29, 30].map((round) => checkLoan(bank, world({ holdings: rich, round })))).toEqual([{ ok: false, reason: 'bank-limit' }, { ok: true }])
  })

  it('CN-35/AC-29: khoản hẹn vòng 9 được nhắc từ vòng 8, vòng 7 chưa nhắc; nợ của người khác thì không', () => {
    const loans = [loan({ id: 'a', due: 9 }), loan({ id: 'b', borrower: 'M', due: 8 })]
    expect([7, 8, 9].map((round) => loansDueSoon('K', round, loans).map((l) => l.id))).toEqual([[], ['a'], ['a']])
  })

  it('CN-35/AC-04: tới đúng vòng hẹn mới tới hạn, khoản hẹn sớm hơn trước', () => {
    const loans = [loan({ id: 'b', due: 9 }), loan({ id: 'a', due: 8 }), loan({ id: 'c', borrower: 'M', due: 1 })]
    expect(dueLoan('K', 7, loans)).toBeUndefined()
    expect(dueLoan('K', 9, loans)?.id).toBe('a')
  })

  it('CN-35/AC-05: ô làm tin không nằm trong phần bán được', () => {
    expect(freeHoldings({ owners: { 39: 'K', 37: 'K' }, levels: {} }, [loan({ tile: 39 })]).owners).toEqual({ 37: 'K' })
  })

  it('CN-35/AC-06: người ra khỏi ván thì nợ của họ xoá, ai nợ họ thì nợ người nhận tài sản', () => {
    const loans = [loan({ id: 'a', borrower: 'K', lender: 'M' }), loan({ id: 'b', borrower: 'M', lender: 'K' }), loan({ id: 'c', borrower: 'S', lender: 'K' })]
    expect(loansAfterExit('K', 'M', loans).map((l) => [l.id, l.lender])).toEqual([['c', 'M']])
    expect(loansAfterExit('K', '', loans).map((l) => [l.id, l.lender])).toEqual([['b', ''], ['c', '']])
  })
})
