import { describe, expect, it } from 'vitest'
import { payToLeave, rollWhileLost } from './signal'
import { takeRoll } from './turn'

describe('Mất tín hiệu', () => {
  it('CN-06/AC-01: ô 25 tung 2+3 tới ô 30 thì ra ô 10 Mất tín hiệu, 2.000 CR, không tung tiếp', () => {
    expect(takeRoll({ position: 25, credits: 2000, doubles: 0 }, [2, 3])).toMatchObject({
      position: 10,
      credits: 2000,
      signalLost: true,
      rollAgain: false,
      reason: 'transfer',
    })
  })

  it('CN-06/AC-02: trả phí ra thì 2.000 còn 1.950', () => {
    expect(payToLeave(2000)).toEqual({ ok: true, credits: 1950 })
  })

  it('CN-06/AC-03: tung 3+3 thì ra, tới ô 16, 2.000 CR, không tung tiếp', () => {
    expect(rollWhileLost({ position: 10, credits: 2000, tries: 0 }, [3, 3])).toMatchObject({
      released: true,
      reason: 'double',
      position: 16,
      credits: 2000,
      tries: 0,
      paid: 0,
    })
  })

  it('CN-06/AC-04: tung 1+2 thì ở lại ô 10, đã thử 1, 2.000 CR', () => {
    expect(rollWhileLost({ position: 10, credits: 2000, tries: 0 }, [1, 2])).toMatchObject({
      released: false,
      reason: 'failed',
      position: 10,
      credits: 2000,
      tries: 1,
      paid: 0,
    })
  })

  it('CN-06/AC-05: đã thử 2 lần, tung 2+5 thì trả 50 (1.950), ra, tới ô 17', () => {
    expect(rollWhileLost({ position: 10, credits: 2000, tries: 2 }, [2, 5])).toMatchObject({
      released: true,
      reason: 'forced',
      position: 17,
      credits: 1950,
      tries: 0,
      paid: 50,
    })
  })
})
