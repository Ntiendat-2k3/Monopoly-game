import { describe, expect, it } from 'vitest'
import { payRent, rentOf } from './rent'

const none = { doubled: false, festival: false, stations: 0, utilities: 0, level: 0 }

describe('tiền thuê', () => {
  it('CN-04/AC-01: Mực chỉ có ô 03, Kính 2.000 đứng ô 03 thì trả 4, còn 1.996', () => {
    expect(rentOf({ tile: 3, owners: { '3': 'Muc' } })).toEqual({ ...none, owner: 'Muc', rent: 4 })
    expect(payRent(2000, 4)).toEqual({ credits: 1996, paid: 4 })
  })

  it('CN-04/AC-02: Mực đủ 01, 03 thì thuê ô 01 là 8 (4 × 2)', () => {
    expect(rentOf({ tile: 1, owners: { '1': 'Muc', '3': 'Muc' } })).toEqual({ ...none, owner: 'Muc', rent: 8, doubled: true })
  })

  it('CN-04/AC-03: thuê bến xe 25, 50, 100, 200 theo số bến cùng chủ', () => {
    const owners: Record<string, string> = {}
    const rents = [5, 15, 25, 35].map((t) => {
      owners[t] = 'Muc'
      return rentOf({ tile: 5, owners })?.rent
    })
    expect(rents).toEqual([25, 50, 100, 200])
  })

  it('CN-05/AC-03: ô 14 có 2 nhà thuê 180; ô 39 khách sạn thuê 1.500', () => {
    const owners = { '14': 'Muc', '39': 'Muc' }
    const levels = { '14': 2, '39': 5 }
    expect(rentOf({ tile: 14, owners, levels })?.rent).toBe(180)
    expect(rentOf({ tile: 39, owners, levels })?.rent).toBe(1500)
  })

  it('CN-26/AC-03: một công ty, tung 7 điểm thì thuê 28', () => {
    expect(rentOf({ tile: 12, owners: { '12': 'Muc' }, diceTotal: 7 })).toEqual({ ...none, owner: 'Muc', rent: 28, utilities: 1 })
  })

  it('CN-26/AC-04: đủ hai công ty, tung 7 điểm thì thuê 70', () => {
    expect(rentOf({ tile: 28, owners: { '12': 'Muc', '28': 'Muc' }, diceTotal: 7 })?.rent).toBe(70)
  })

  it('CN-26/AC-06: hội chợ ở ô 39 đất trống, không đủ khu thì thuê 100', () => {
    expect(rentOf({ tile: 39, owners: { '39': 'Kinh' }, festival: 39 })).toEqual({ ...none, owner: 'Kinh', rent: 100, festival: true })
  })

  it('CN-24/AC-01: thuê ở vòng 29, 30, 35, 40', () => {
    const owners = { '39': 'Muc', '5': 'Muc', '12': 'Muc' }
    const at = (tile: number) => [29, 30, 35, 40].map((round) => rentOf({ tile, owners, levels: { '39': 1 }, round, diceTotal: 7 })?.rent)
    expect(at(39)).toEqual([200, 400, 600, 1000])
    expect(at(5)).toEqual([25, 50, 75, 125])
    expect(at(12)).toEqual([28, 56, 84, 140])
  })
})
