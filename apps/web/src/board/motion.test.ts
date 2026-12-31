import { describe, expect, it } from 'vitest'
import { DICE_MS, arrivalMs, lingerMs, type Roll } from './motion'

it('CN-41/AC-25: trên trời xúc xắc nằm lại tới khi quân đi xong; không đi đâu thì vẫn nằm thêm hơn một giây', () => {
  const walk = (n: number): Roll => ({ dice: [3, 5], move: { player: 'a', from: 0, walk: Array.from({ length: n }, (_, i) => i + 1), jump: null } })
  expect(lingerMs(walk(12))).toBe(arrivalMs(walk(12), false))
  expect(lingerMs(walk(2))).toBeGreaterThan(arrivalMs(walk(2), false))
  expect(lingerMs({ dice: [3, 5], move: null }) - DICE_MS).toBeGreaterThan(1000)
  // Người khác tung thì xóc ngắn hơn, nhưng `start` đã lùi lại chừng đó: mốc ẩn vẫn là lúc quân tới nơi.
  expect(lingerMs({ ...walk(12), skip: 1600 }) - 1600).toBe(arrivalMs({ ...walk(12), skip: 1600 }, false))
})

describe('CN-42: map Tết', () => {
  it.todo('CN-42/AC-15: từ ô 39 sang ô 00 quân đi trên đường trước đình')
})
