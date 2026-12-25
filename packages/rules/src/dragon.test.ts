import { describe, expect, it } from 'vitest'
import { settleTribute, sprayAt, tributeSeats } from './dragon'

describe('CN-37: rồng giữa hồ', () => {
  it('CN-37/AC-01: vòng 1 tặng 50, vòng chia hết cho 3 tặng số vòng nhân 10, trần 80', () => {
    expect([1, 2, 3, 4, 5, 6, 9, 10, 12, 15, 30, 60].map(sprayAt)).toEqual([50, 0, 30, 0, 0, 60, 80, 0, 80, 80, 80, 80])
  })
})

describe('CN-38: rồng đòi cống', () => {
  it('CN-38/AC-01: vòng chia hết cho 5 mỗi nhà có từ 50 CR phải góp; còn một nhà thì thôi', () => {
    const credits = { K: 500, M: 49, S: 50, L: 900 }
    expect([1, 3, 4, 6].map((r) => tributeSeats(r, credits))).toEqual([[], [], [], []])
    expect(tributeSeats(5, credits)).toEqual(['K', 'S', 'L'])
    expect(tributeSeats(10, { K: 500, M: 10 })).toEqual([])
  })

  it('CN-38/AC-02: bốn nhà góp đủ 200 thì ai góp nấy trả, không ai bị quắp', () => {
    const credits = { K: 500, M: 500, S: 500, L: 500 }
    expect(settleTribute({ K: 50, M: 50, S: 50, L: 50 }, credits, () => 0)).toEqual({ need: 200, total: 200, gave: { K: 50, M: 50, S: 50, L: 50 }, victim: '', paid: { K: 50, M: 50, S: 50, L: 50 } })
    expect(settleTribute({ K: 100, M: 50, S: 50, L: 0 }, credits, () => 0)).toMatchObject({ victim: '', paid: { K: 100, M: 50, S: 50, L: 0 } })
  })

  it('CN-38/AC-03: góp thiếu thì trả lại hết, quắp 200 của người góp ít nhất; bằng nhau thì bốc một người; có ít hơn thì lấy hết', () => {
    const credits = { K: 500, M: 500, S: 500, L: 120 }
    expect(settleTribute({ K: 50, M: 50, S: 0, L: 50 }, credits, () => 0)).toEqual({ need: 200, total: 150, gave: { K: 50, M: 50, S: 0, L: 50 }, victim: 'S', paid: { K: 0, M: 0, S: 200, L: 0 } })
    expect([0, 0.99].map((x) => settleTribute({ K: 0, M: 100, S: 0, L: 50 }, credits, () => x).victim)).toEqual(['K', 'S'])
    expect(settleTribute({ K: 50, M: 50, S: 50, L: 0 }, credits, () => 0).paid.L).toBe(120)
  })
})
