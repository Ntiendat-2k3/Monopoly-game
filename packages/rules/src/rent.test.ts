import { describe, expect, it } from 'vitest'
import { payRent, rentOf } from './rent'

describe('tiền thuê', () => {
  it('CN-04/AC-01: Mực chỉ có ô 02, Kính 1.500 đứng ô 02 thì trả 4, còn 1.496', () => {
    expect(rentOf(2, { '2': 'Muc' })).toEqual({ owner: 'Muc', rent: 4, doubled: false, ferries: 0, level: 0 })
    expect(payRent(1500, 4)).toEqual({ credits: 1496, paid: 4 })
  })

  it('CN-04/AC-02: Mực đủ 01, 02, 04 thì thuê ô 01 là 4 (2 × 2)', () => {
    expect(rentOf(1, { '1': 'Muc', '2': 'Muc', '4': 'Muc' })).toEqual({ owner: 'Muc', rent: 4, doubled: true, ferries: 0, level: 0 })
  })

  it('CN-04/AC-03: thuê phà 50 khi chủ có 1 phà, 100 khi có 2', () => {
    expect(rentOf(6, { '6': 'Muc' })).toEqual({ owner: 'Muc', rent: 50, doubled: false, ferries: 1, level: 0 })
    expect(rentOf(6, { '6': 'Muc', '18': 'Muc' })).toEqual({ owner: 'Muc', rent: 100, doubled: false, ferries: 2, level: 0 })
  })

  it('CN-05/AC-03: ô 04 có 2 nhà thuê 90; ô 23 khách sạn thuê 1.150', () => {
    expect(rentOf(4, { '4': 'Muc' }, { '4': 2 })?.rent).toBe(90)
    expect(rentOf(23, { '23': 'Muc' }, { '23': 5 })?.rent).toBe(1150)
  })

  it('CN-24/AC-01: từ vòng 30 thuê lô và phà gấp đôi, ô thế chấp vẫn không thu', () => {
    const owners = { '1': 'Muc', '2': 'Muc', '4': 'Muc', '6': 'Muc', '23': 'Muc' }
    const rents = (round: number) => [23, 6, 1].map((tile) => rentOf(tile, owners, { '23': 1 }, {}, round)?.rent)
    expect(rents(29)).toEqual([110, 50, 4])
    expect(rents(30)).toEqual([220, 100, 8])
    expect(rentOf(23, owners, {}, { '23': true }, 30)).toBeNull()
  })
})
