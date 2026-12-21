import { describe, expect, it } from 'vitest'
import { START_CREDITS, resolveOrder, takeRoll, turnOrder } from './turn'

describe('lượt chơi', () => {
  it('CN-02/AC-01: tổng cao nhất đi trước, rồi đi vòng; mỗi người 1.500 CR', () => {
    // Kính tung 2+3, Mực tung 6+3
    expect(resolveOrder({ Kinh: 5, Muc: 9 })).toEqual({ first: 'Muc' })
    expect(turnOrder(['Kinh', 'Muc'], 'Muc')).toEqual(['Muc', 'Kinh'])
    expect(START_CREDITS).toBe(1500)
  })

  it('CN-02/AC-03: ô 20 tung 3+2 tới ô 01, nhận 200 thành 1.700 CR, hết lượt tung', () => {
    expect(takeRoll({ position: 20, credits: 1500, doubles: 0 }, [3, 2])).toEqual({
      position: 1,
      credits: 1700,
      doubles: 0,
      signalLost: false,
      rollAgain: false,
      passedSalary: true,
    })
  })

  it('CN-02/AC-05: ra đôi 4+4 lần đầu thì tới ô 08 và được tung tiếp', () => {
    expect(takeRoll({ position: 0, credits: 1500, doubles: 0 }, [4, 4])).toMatchObject({
      position: 8,
      credits: 1500,
      doubles: 1,
      rollAgain: true,
      signalLost: false,
    })
  })

  it('CN-02/AC-06: đôi lần ba vào ô 09 Mất tín hiệu, không nhận lương', () => {
    expect(takeRoll({ position: 20, credits: 1500, doubles: 2 }, [5, 5])).toMatchObject({
      position: 9,
      credits: 1500,
      signalLost: true,
      rollAgain: false,
      passedSalary: false,
    })
  })
})
