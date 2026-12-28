import { describe, expect, it } from 'vitest'
import type { GameSnapshot } from '@benden/protocol'
import { Vector3 } from 'three'
import { placeLifted } from './pose'
import { compare, cues } from './motion'
import { AIR_MS, chopperAt, rideMs } from './ride'

const seat = (position: number) => ({ a: { position, credits: 0 }, b: { position: 20, credits: 0 } }) as unknown as GameSnapshot['players']
const game = (change: Partial<GameSnapshot>) => ({ phase: 'playing', turn: 'a', round: 26, isle: 'broken', stateVersion: 1, lastRoll: [], lastCard: {}, lastSignal: {}, levels: {}, owners: {}, log: [], ...change }) as unknown as GameSnapshot

describe('CN-39: trực thăng', () => {
  it('CN-39/AC-22: đảo đã vỡ, bị bắt thì đi bằng trực thăng, có còi và tiếng cánh quạt; chưa vỡ thì vẫn xe', () => {
    const go = (broken: boolean) => {
      const before = game({ isle: broken ? 'broken' : '', turnStep: 'arrest', players: seat(33) } as Partial<GameSnapshot>)
      const now = game({ isle: broken ? 'broken' : '', turnStep: 'end', players: seat(10), stateVersion: 2 } as Partial<GameSnapshot>)
      const change = compare(before, now)
      if (typeof change !== 'object') throw new Error('phải có cảnh di chuyển')
      return { move: change.roll!.move, loud: cues(before, now, change.roll, false), still: cues(before, now, change.roll, true) }
    }
    const air = go(true)
    expect(air.move).toEqual({ player: 'a', from: 33, walk: [], jump: 10, ride: true, air: true })
    expect(air.loud).toEqual([{ sound: 'siren', at: 0, ms: AIR_MS }, { sound: 'chopper', at: 0, ms: AIR_MS }])
    expect(air.still).toEqual([])
    const road = go(false)
    expect(road.move).not.toHaveProperty('air')
    expect(road.loud).toEqual([{ sound: 'siren', at: 0, ms: rideMs(33) }])
  })

  it('CN-39/AC-23: dưới 4 giây, treo quân từ chỗ đứng, qua nóc nhà, thả đúng ô 10, không giật', () => {
    expect(AIR_MS).toBeLessThan(4000)
    const end = { x: -5.4, z: 5.4 }
    for (const from of [{ x: 5.4, z: -5.4 }, { x: 5.4, z: 1 }, { x: -5.4, z: -3 }, { x: -3, z: 5.4 }]) {
      const pawn = new Vector3()
      expect(placeLifted(pawn, from, end, 0)).toBe(true)
      expect(pawn.toArray()).toEqual([from.x, 0, from.z])
      const last = pawn.clone()
      let top = 0
      for (let t = 0; t < AIR_MS; t += 10) {
        placeLifted(pawn, from, end, t)
        expect(pawn.distanceTo(last)).toBeLessThan(0.16)
        const { x, z, rope } = chopperAt(from, end, t)
        // Rời đất thì phải đang có dây.
        if (pawn.y > 0.001) expect(rope).toBe(true)
        const [gone, left] = [Math.hypot(x - from.x, z - from.z), Math.hypot(x - end.x, z - end.z)]
        if (gone > 0.1 && left > 0.1) expect(pawn.y).toBeGreaterThan(1.4)
        top = Math.max(top, pawn.y)
        last.copy(pawn)
      }
      expect(top).toBeCloseTo(1.5, 2)
      expect(placeLifted(pawn, from, end, AIR_MS)).toBe(false)
      expect(pawn.toArray()).toEqual([end.x, 0, end.z])
    }
  })
})
