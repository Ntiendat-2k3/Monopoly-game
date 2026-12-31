import { describe, expect, it } from 'vitest'
import { BOARD, advance, pathOf } from './board'
import { tetDay } from './tet'

describe('CN-42: map Tết', () => {
  it('CN-42/AC-01: bàn Tết đi 40 ô như bàn đầu, qua ô 00 có lương', () => {
    expect(pathOf('tet')).toEqual(BOARD.map((t) => t.id))
    expect(advance(38, 3, 'tet')).toEqual({ position: 1, passedSalary: true })
  })

  it('CN-42/AC-04: mỗi vòng một ngày; lân từ vòng 24, đêm ở vòng 23 và 30, nêu tới hết vòng 26', () => {
    const rounds = [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 40]
    expect(rounds.map((r) => tetDay(r).key)).toEqual(['chap25', 'chap28', 'giao-thua', 'mung1', 'mung2', 'mung3', 'mung7', 'hoi-xuan', 'hoi-xuan', 'ram', 'hoi-xuan', 'hoi-xuan'])
    expect(rounds.filter((r) => tetDay(r).night)).toEqual([23, 30])
    expect(rounds.filter((r) => !tetDay(r).lions)).toEqual([21, 22, 23])
    expect(rounds.filter((r) => tetDay(r).pole)).toEqual([21, 22, 23, 24, 25, 26])
  })
})
