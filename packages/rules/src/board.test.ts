import { describe, expect, it } from 'vitest'
import { BOARD, DISTRICTS, advance, lotsIn, priceOf, purchase } from './board'

describe('bản đồ 24 ô', () => {
  it('có 24 ô, mã ô trùng vị trí', () => {
    expect(BOARD).toHaveLength(24)
    BOARD.forEach((t, i) => expect(t.id).toBe(i))
  })

  it('có 15 lô trong 5 khu, mỗi khu 3 lô', () => {
    expect(BOARD.filter((t) => t.kind === 'lot')).toHaveLength(15)
    for (const d of DISTRICTS) expect(lotsIn(d)).toHaveLength(3)
  })

  it('có 2 bến phà, 3 ô sự kiện', () => {
    expect(BOARD.filter((t) => t.kind === 'ferry').map((t) => t.id)).toEqual([6, 18])
    expect(BOARD.filter((t) => t.kind === 'event').map((t) => t.id)).toEqual([3, 12, 20])
  })
})

describe('di chuyển', () => {
  it('từ ô 23 đi 1 bước về 00 và được tính qua điểm lương', () => {
    expect(advance(23, 1)).toEqual({ position: 0, passedSalary: true })
  })

  it('đi trong vòng không qua điểm lương', () => {
    expect(advance(2, 5)).toEqual({ position: 7, passedSalary: false })
  })

  it('CN-03/AC-01: mua ô 01 giá 60 thì 1.500 còn 1.440', () => {
    expect(priceOf(1)).toBe(60)
    expect(purchase(1500, 1)).toEqual({ ok: true, credits: 1440, price: 60 })
  })
})
