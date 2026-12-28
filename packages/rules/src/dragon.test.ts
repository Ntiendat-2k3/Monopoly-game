import { describe, expect, it } from 'vitest'
import { nextFlight, settleTribute, sprayAt, tributeChoices, tributeSeats, tributeShare } from './dragon'

describe('CN-37: rồng giữa hồ', () => {
  it('CN-37/AC-01: vòng 1 và 5 tặng 50, rồi cứ 5 vòng tặng 100, nhân theo hệ số tiền thuê', () => {
    expect([1, 2, 3, 4, 5, 6, 9, 10, 15, 25, 30, 35, 40, 41, 60].map(sprayAt)).toEqual([50, 0, 0, 0, 50, 0, 0, 100, 100, 100, 200, 300, 500, 0, 500])
  })
})

describe('CN-41: rồng nhìn một cạnh tới lần bay kế tiếp', () => {
  it('CN-41/AC-23: lần bay kế tiếp là vòng thưởng hay vòng đòi cống gần nhất', () => {
    expect([30, 34, 35, 36, 40, 42, 45, 48, 50, 54, 55, 59].map(nextFlight)).toEqual([35, 35, 36, 40, 42, 45, 48, 50, 54, 55, 60, 60])
  })
})

describe('CN-38: rồng đòi cống', () => {
  it('CN-38/AC-01: vòng chia hết cho 6 mỗi nhà đủ một phần cống phải góp; còn một nhà thì thôi', () => {
    const credits = { K: 500, M: 39, S: 40, L: 900 }
    expect([1, 3, 5, 7].map((r) => tributeSeats(r, credits))).toEqual([[], [], [], []])
    expect(tributeSeats(6, credits)).toEqual(['K', 'S', 'L'])
    expect(tributeSeats(12, { K: 500, M: 10 })).toEqual([])
    // Vòng 42 thuê ×5 nên phần cống là 400: nhà có 40 được tha.
    expect(tributeSeats(42, credits)).toEqual(['K', 'L'])
  })

  it('CN-38/AC-29: phần cống mỗi nhà bằng 0,8 mức rồng đang tặng; góp 0, một phần hay hai phần', () => {
    expect([6, 12, 24, 30, 36, 42, 60].map(tributeShare)).toEqual([40, 80, 80, 160, 240, 400, 400])
    expect([tributeChoices(6), tributeChoices(36)]).toEqual([[0, 40, 80], [0, 240, 480]])
    for (const round of [30, 60]) expect(tributeShare(round)).toBeLessThan(sprayAt(round))
  })

  it('CN-38/AC-02: bốn nhà góp đủ 200 thì ai góp nấy trả, không ai bị quắp', () => {
    const credits = { K: 500, M: 500, S: 500, L: 500 }
    expect(settleTribute({ K: 50, M: 50, S: 50, L: 50 }, credits, 50, () => 0)).toEqual({ need: 200, total: 200, gave: { K: 50, M: 50, S: 50, L: 50 }, victim: '', paid: { K: 50, M: 50, S: 50, L: 50 } })
    expect(settleTribute({ K: 100, M: 50, S: 50, L: 0 }, credits, 50, () => 0)).toMatchObject({ victim: '', paid: { K: 100, M: 50, S: 50, L: 0 } })
  })

  it('CN-38/AC-03: góp thiếu thì trả lại hết, quắp 200 của người góp ít nhất; bằng nhau thì bốc một người; có ít hơn thì lấy hết', () => {
    const credits = { K: 500, M: 500, S: 500, L: 120 }
    expect(settleTribute({ K: 50, M: 50, S: 0, L: 50 }, credits, 50, () => 0)).toEqual({ need: 200, total: 150, gave: { K: 50, M: 50, S: 0, L: 50 }, victim: 'S', paid: { K: 50, M: 50, S: 200, L: 50 } })
    expect([0, 0.99].map((x) => settleTribute({ K: 0, M: 100, S: 0, L: 50 }, credits, 50, () => x).victim)).toEqual(['K', 'S'])
    expect(settleTribute({ K: 50, M: 50, S: 50, L: 0 }, credits, 50, () => 0).paid.L).toBe(120)
  })
})
