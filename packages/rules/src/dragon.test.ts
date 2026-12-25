import { describe, expect, it } from 'vitest'
import { snatchAt, sprayAt } from './dragon'

describe('CN-37: rồng giữa hồ', () => {
  it('CN-37/AC-01: vòng 1 tặng 50, vòng chia hết cho 3 tặng số vòng nhân 10, trần 100', () => {
    expect([1, 2, 3, 4, 5, 6, 9, 10, 12, 15, 30, 60].map(sprayAt)).toEqual([50, 0, 30, 0, 0, 60, 90, 0, 100, 100, 100, 100])
  })

  it('CN-37/AC-02: vòng chia hết cho 5 lấy 100 của một người bất kỳ, có ít hơn thì lấy hết', () => {
    const credits = { K: 500, M: 60, S: 0 }
    expect([1, 3, 4, 6].map((r) => snatchAt(r, credits, () => 0))).toEqual([null, null, null, null])
    expect([0, 0.34, 0.99].map((x) => snatchAt(5, credits, () => x))).toEqual([{ from: 'K', amount: 100 }, { from: 'M', amount: 60 }, { from: 'S', amount: 0 }])
    expect(snatchAt(10, {}, () => 0)).toBeNull()
  })
})
