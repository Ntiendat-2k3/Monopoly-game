import { describe, expect, it } from 'vitest'
import { canHaunt, ghostAt, hauntOdds, hauntedTiles, scare } from './ghost'

describe('CN-40: ma cháy túi', () => {
  it('CN-40/AC-01: ám ô đang đứng và hai ô sát bên, trừ ô 10 và ô 30; đảo vỡ thì tính cả ô khe', () => {
    expect(hauntedTiles(12)).toEqual([11, 12, 13])
    expect(hauntedTiles(0)).toEqual([39, 0, 1])
    expect(hauntedTiles(9)).toEqual([8, 9])
    expect(hauntedTiles(5, 'broken')).toEqual([4, 5, 40])
    expect(hauntedTiles(-1)).toEqual([])
  })

  it('CN-40/AC-02: rơi 20 CR cho người nghèo nhất; chính người nghèo nhất thì chỉ giật mình; có ít hơn thì rơi phần đang có', () => {
    const none = { owners: {}, levels: {} }
    const order = ['a', 'b', 'c']
    const credits = { a: 900, b: 500, c: 300 }
    expect(scare('a', credits, order, none, 5)).toEqual({ to: 'c', amount: 20 })
    expect(scare('c', credits, order, none, 5)).toEqual({ to: '', amount: 0 })
    const lands = { owners: { 37: 'a', 39: 'a' }, levels: {} }
    expect(scare('a', { a: 12, b: 500, c: 300 }, order, lands, 5)).toEqual({ to: 'c', amount: 12 })
    expect(scare('a', { a: 0, b: 500, c: 300 }, order, lands, 5)).toEqual({ to: '', amount: 0 })
  })

  it('CN-40/AC-03: chỗ hai ma cùng ám thì ma đứng đúng ô được hù, không thì ma đầu tiên', () => {
    const ghosts = [{ id: 'A', tile: 12 }, { id: 'B', tile: 13 }]
    expect([13, 12, 11, 20].map((t) => ghostAt(t, ghosts))).toEqual(['B', 'A', 'A', ''])
    expect(ghostAt(12, [{ id: 'A', tile: -1 }])).toBe('')
    expect([13, 14, 10, 30, 40].map((t) => canHaunt(t, ghosts))).toEqual([false, true, false, false, false])
  })

  it('CN-40/AC-12: khả năng tung một lần mà dừng trong vùng ám', () => {
    expect([7, 12, 20].map((t) => hauntOdds(t, 0))).toEqual([16, 3, 0])
  })
})
