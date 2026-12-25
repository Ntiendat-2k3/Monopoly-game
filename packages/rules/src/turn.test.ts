import { describe, expect, it } from 'vitest'
import { resolveOrder, startCredits, startsNewRound, takeRoll, turnOrder } from './turn'

describe('lượt chơi', () => {
  it('CN-02/AC-01: tổng cao nhất đi trước, rồi đi vòng', () => {
    // Kính tung 2+3, Mực tung 6+3
    expect(resolveOrder({ Kinh: 5, Muc: 9 })).toEqual({ first: 'Muc' })
    expect(turnOrder(['Kinh', 'Muc'], 'Muc')).toEqual(['Muc', 'Kinh'])
  })

  it('CN-02/AC-17: tiền đầu ván theo thứ tự đi là 2.500, 2.560, 2.620, 2.680 CR', () => {
    expect([0, 1, 2, 3].map(startCredits)).toEqual([2500, 2560, 2620, 2680])
  })

  it('CN-24/AC-02: sang vòng mới khi quyền đi quay lại người đứng trước, kể cả khi người vừa đi bị loại', () => {
    const order = ['A', 'B', 'C']
    expect(startsNewRound(order, 'B', 'C')).toBe(false)
    expect(startsNewRound(order, 'C', 'A')).toBe(true)
    // `order` luôn là thứ tự cũ, nên người vừa đi bị loại hay không cũng cho cùng kết quả.
    expect(startsNewRound(order, 'A', 'B')).toBe(false)
  })

  it('CN-02/AC-03: ô 36 tung 3+2 tới ô 01, nhận 250 thành 2.250 CR, hết lượt tung', () => {
    expect(takeRoll({ position: 36, credits: 2000, doubles: 0 }, [3, 2])).toEqual({
      position: 1,
      credits: 2250,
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

  it('CN-02/AC-06: đôi lần ba ra ô 10 Đảo Mất Sóng, không nhận lương', () => {
    expect(takeRoll({ position: 35, credits: 2000, doubles: 2 }, [5, 5])).toMatchObject({
      position: 10,
      credits: 2000,
      signalLost: true,
      rollAgain: false,
      passedSalary: false,
    })
  })
})
