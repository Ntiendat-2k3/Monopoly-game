import { describe, expect, it } from 'vitest'
import { payToLeave, rollWhileLost } from './signal'
import { takeRoll } from './turn'

describe('Mất tín hiệu', () => {
  it('CN-06/AC-01: ô 17 tung 2+3 tới ô 22 thì vào ô 09 Mất tín hiệu, 1.500 CR, không tung tiếp', () => {
    expect(takeRoll({ position: 17, credits: 1500, doubles: 0 }, [2, 3])).toMatchObject({
      position: 9,
      credits: 1500,
      signalLost: true,
      rollAgain: false,
      reason: 'transfer',
    })
  })

  it('CN-06/AC-02: trả phí ra thì 1.500 còn 1.450', () => {
    expect(payToLeave(1500)).toEqual({ ok: true, credits: 1450 })
  })

  it('CN-06/AC-03: tung 3+3 thì ra, tới ô 15, 1.500 CR, không tung tiếp', () => {
    expect(rollWhileLost({ position: 9, credits: 1500, tries: 0 }, [3, 3])).toMatchObject({
      released: true,
      reason: 'double',
      position: 15,
      credits: 1500,
      tries: 0,
      paid: 0,
    })
  })

  it('CN-06/AC-04: tung 1+2 thì ở lại ô 09, đã thử 1, 1.500 CR', () => {
    expect(rollWhileLost({ position: 9, credits: 1500, tries: 0 }, [1, 2])).toMatchObject({
      released: false,
      reason: 'failed',
      position: 9,
      credits: 1500,
      tries: 1,
      paid: 0,
    })
  })

  it('CN-06/AC-05: đã thử 2 lần, tung 2+5 thì trả 50 (1.450), ra, tới ô 16', () => {
    expect(rollWhileLost({ position: 9, credits: 1500, tries: 2 }, [2, 5])).toMatchObject({
      released: true,
      reason: 'forced',
      position: 16,
      credits: 1450,
      tries: 0,
      paid: 50,
    })
  })
})
