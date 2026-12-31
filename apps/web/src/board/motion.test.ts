import { Vector3 } from 'three'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { GameSnapshot } from '@benden/protocol'
import type { Isle } from '@benden/rules'
import { split, tokenPlacement } from './layout'
import { CROSS_MS, DICE_MS, STEP_MS, arrivalMs, compare, lingerMs, type Roll } from './motion'
import { placeMoving } from './pose'

it('CN-41/AC-25: trên trời xúc xắc nằm lại tới khi quân đi xong; không đi đâu thì vẫn nằm thêm hơn một giây', () => {
  const walk = (n: number): Roll => ({ dice: [3, 5], move: { player: 'a', from: 0, walk: Array.from({ length: n }, (_, i) => i + 1), jump: null } })
  expect(lingerMs(walk(12))).toBe(arrivalMs(walk(12), false))
  expect(lingerMs(walk(2))).toBeGreaterThan(arrivalMs(walk(2), false))
  expect(lingerMs({ dice: [3, 5], move: null }) - DICE_MS).toBeGreaterThan(1000)
  // Người khác tung thì xóc ngắn hơn, nhưng `start` đã lùi lại chừng đó: mốc ẩn vẫn là lúc quân tới nơi.
  expect(lingerMs({ ...walk(12), skip: 1600 }) - 1600).toBe(arrivalMs({ ...walk(12), skip: 1600 }, false))
})

describe('CN-42: map Tết', () => {
  beforeEach(() => Object.assign(split, { tet: true }))
  afterEach(() => Object.assign(split, { tet: false }))
  const state = (stateVersion: number, position: number, lastRoll: number[], isle: Isle) =>
    ({ stateVersion, phase: 'playing', turnStep: stateVersion === 1 ? 'roll' : 'end', turn: 'kinh', isle, lastRoll, log: [], players: { kinh: { position, signalTries: 0, orderRoll: 0, mustReroll: false, ringFrom: -1, ringLeft: 0 } } }) as unknown as GameSnapshot
  const rolled = (isle: Isle) => {
    const change = compare(state(1, 38, [], isle), state(2, 1, [1, 2], isle))
    if (typeof change === 'string' || !change.roll?.move) throw Error('phải có lần tung')
    return { roll: change.roll, move: change.roll.move }
  }

  it('CN-42/AC-15: từ ô 39 sang ô 00 quân đi trên đường trước đình, mất 2,4 giây; bước khác đi từng ô', () => {
    const { roll, move } = rolled('tet')
    expect(move).toMatchObject({ walk: [39, 0, 1], jump: null, cross: 1 })
    expect(CROSS_MS).toBe(2400)
    expect(arrivalMs(roll, false)).toBe(DICE_MS + 2 * STEP_MS + CROSS_MS)

    const at = new Vector3()
    const place = (ms: number) => placeMoving(at, move, tokenPlacement(38), tokenPlacement, tokenPlacement(1), DICE_MS + ms)
    for (const f of [0.25, 0.4, 0.5, 0.6, 0.75]) {
      expect(place(STEP_MS + f * CROSS_MS)).toBe(true)
      expect(at.z, `lúc ${f}`).toBeGreaterThan(-13.9)
      expect(at.z, `lúc ${f}`).toBeLessThan(-10.2)
    }
    // Tới đúng ô 39, đúng ô 00 rồi mới đi tiếp sang ô 01.
    for (const [ms, tile] of [[STEP_MS, 39], [STEP_MS + CROSS_MS, 0]] as const) {
      place(ms)
      expect(Math.hypot(at.x - tokenPlacement(tile).x, at.z - tokenPlacement(tile).z), `ô ${tile}`).toBeLessThan(0.05)
    }
    expect(place(2 * STEP_MS + CROSS_MS + 1)).toBe(false)
  })

  it('CN-42/AC-15: bàn khác không có đường trước đình', () => {
    split.tet = false
    const { roll, move } = rolled('')
    expect(move.cross).toBeUndefined()
    expect(arrivalMs(roll, false)).toBe(DICE_MS + 3 * STEP_MS)
  })
})
