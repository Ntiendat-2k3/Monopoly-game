import { expect, test } from '@playwright/test'
import type { GameSnapshot, LogReason, PlayerSnapshot } from '@benden/protocol'
import { Quaternion, Vector3 } from 'three'
import { DICE_MS, STEP_MS, compare, cues } from '../src/board/motion'
import { FACES, placeMoving, placeRiding, restingFace } from '../src/board/pose'
import { tilePlacement, tokenPlacement } from '../src/board/layout'
import { GET_IN_MS, GET_OUT_MS, ROAD, ROAD_WIDTH, carAt, rideMs } from '../src/board/ride'

const PLAYER = {
  position: 0,
  doubles: 0,
  signalLost: false,
  signalTries: 0,
  orderRoll: 7,
  mustReroll: false,
  bankrupt: false,
} as PlayerSnapshot

type Change = Partial<Omit<GameSnapshot, 'players'>> & { a?: Partial<PlayerSnapshot> }

/** Trạng thái gọn: chỉ các trường mà phần diễn lại đọc. */
function state(change: Change = {}): GameSnapshot {
  const { a, ...rest } = change
  return { stateVersion: 1, phase: 'playing', turn: 'a', lastRoll: [1, 2], log: [], lastCard: { seq: 0 }, players: { a: { ...PLAYER, ...a }, b: PLAYER }, ...rest } as GameSnapshot
}
const next = (change: Change) => state({ stateVersion: 2, ...change })

function rollOf(prev: GameSnapshot, after: GameSnapshot) {
  const change = compare(prev, after)
  return typeof change === 'string' ? change : change.roll
}

test('CN-19/AC-01: quân đi lần lượt từng ô, qua ô 39 thì về 00', () => {
  expect(rollOf(state({ a: { position: 5 } }), next({ lastRoll: [3, 4], a: { position: 12 } }))).toEqual({
    dice: [3, 4],
    move: { player: 'a', from: 5, walk: [6, 7, 8, 9, 10, 11, 12], jump: null },
  })
  const across = rollOf(state({ a: { position: 36 } }), next({ lastRoll: [2, 3], a: { position: 1 } }))
  expect(across).toMatchObject({ move: { walk: [37, 38, 39, 0, 1], jump: null } })
  // Mỗi mốc 160 ms quân đứng đúng ô kế tiếp, cuối cùng dừng ở ô đích.
  if (!across || typeof across === 'string' || !across.move) throw new Error('phải có đường đi')
  const at = new Vector3()
  for (const [i, tile] of [37, 38, 39, 0, 1].entries()) {
    placeMoving(at, across.move, tokenPlacement(36), tokenPlacement, tokenPlacement(1), DICE_MS + (i + 1) * STEP_MS)
    expect(at.x).toBeCloseTo(tokenPlacement(tile, 0).x, 5)
    expect(at.z).toBeCloseTo(tokenPlacement(tile, 0).z, 5)
  }
  expect(placeMoving(at, across.move, tokenPlacement(36), tokenPlacement, tokenPlacement(1), 60_000)).toBe(false)
})

test('CN-19/AC-02: ô 30 thì đi tới rồi đứng đó, đôi lần ba thì đứng yên; đi theo cai ngục thì lên xe tới 10, không xóc', () => {
  const caught = { turn: 'a', turnStep: 'arrest' } as const
  const turn = { turn: 'a', turnStep: 'roll' } as const
  expect(rollOf(state({ ...turn, a: { position: 28 } }), next({ ...caught, lastRoll: [1, 1], a: { position: 30, doubles: 1 } }))).toMatchObject({ move: { walk: [29, 30], jump: null } })
  // Ra đúng hai mặt cũ vẫn là lần tung mới.
  expect(rollOf(state({ ...turn, lastRoll: [5, 5], a: { position: 4, doubles: 2 } }), next({ ...caught, lastRoll: [5, 5], a: { position: 4, doubles: 3 } }))).toEqual({ dice: [5, 5], move: null })
  const gone = next({ turn: 'a', turnStep: 'end', a: { position: 10, signalLost: true } })
  expect(rollOf(state({ ...caught, a: { position: 30 } }), gone)).toEqual({ dice: null, wait: 0, move: { player: 'a', from: 30, walk: [], jump: 10, ride: true } })
  // Không chịu đi: không có gì di chuyển.
  expect(rollOf(state({ ...caught, a: { position: 30 } }), next({ ...caught, a: { position: 30 } }))).toBeNull()
})

test('CN-19/AC-16: xe đón đúng ô bị bắt, chạy trên đường tới cổng tù, thả quân xuống ô 10', () => {
  const end = tokenPlacement(10)
  const seat = new Vector3()
  for (let tile = 0; tile < 40; tile++) {
    if (tile === 10) continue
    const total = rideMs(tile)
    expect(total).toBeLessThan(4000)
    // Đón ở mép trong ô: cách tâm ô không quá nửa ô và nửa đường (góc thì theo đường chéo).
    const start = carAt(tile, 0)
    const place = tilePlacement(tile)
    expect(Math.hypot(start.x - place.x, start.z - place.z)).toBeLessThan(tile % 10 === 0 ? 1.6 : 1.1)
    let far = 0
    let last = start
    for (let t = 0; t <= total; t += 10) {
      const car = carAt(tile, t)
      const reach = Math.max(Math.abs(car.x), Math.abs(car.z))
      // Trên đường, trừ đoạn rẽ vào cổng ở góc ô 10.
      if (car.x > -ROAD && car.z < ROAD) expect(Math.abs(reach - ROAD)).toBeLessThan(ROAD_WIDTH / 2)
      const step = Math.hypot(car.x - last.x, car.z - last.z)
      expect(step).toBeLessThan(0.15)
      far += step
      last = car
    }
    expect(far).toBeLessThan(4 * ROAD + 0.6)
    expect(last.x).toBeLessThan(-ROAD - 0.1)
    expect(last.z).toBeGreaterThan(ROAD + 0.1)

    const from = tokenPlacement(tile)
    expect(placeRiding(seat, tile, from, end, 0, 1)).toBe(true)
    expect([seat.x, seat.z]).toEqual([from.x, from.z])
    placeRiding(seat, tile, from, end, (GET_IN_MS + total - GET_OUT_MS) / 2, 1)
    const half = carAt(tile, (GET_IN_MS + total - GET_OUT_MS) / 2)
    expect(Math.hypot(seat.x - half.x, seat.z - half.z)).toBeLessThan(0.3)
    expect(placeRiding(seat, tile, from, end, total, 1)).toBe(false)
    expect([seat.x, seat.y, seat.z]).toEqual([end.x, 0, end.z])
  }
})

test('CN-19/AC-03: mặt máy chủ gửi ngửa lên, hai mặt đối nhau cộng bằng 7', () => {
  for (const value of [1, 2, 3, 4, 5, 6]) {
    const face = new Vector3(...FACES[value]!)
    expect(face.clone().add(new Vector3(...FACES[7 - value]!)).length()).toBe(0)
    for (const yaw of [0, 0.35, -0.5]) expect(face.clone().applyQuaternion(restingFace(new Quaternion(), value, yaw)).y).toBeCloseTo(1, 5)
  }
})

test('CN-19/AC-04: ra đúng hai mặt cũ vẫn là lần tung mới; vào lại hay lỡ lệnh thì không diễn lại', () => {
  expect(rollOf(state(), next({ a: { position: 3 } }))).toMatchObject({ dice: [1, 2] })
  const lost = { position: 10, signalLost: true }
  expect(rollOf(state({ a: lost }), next({ a: { ...lost, signalTries: 1 } }))).toEqual({ dice: [1, 2], move: null })
  expect(rollOf(state({ phase: 'order', a: { orderRoll: 0 } }), next({ phase: 'order', a: { orderRoll: 3 } }))).toEqual({ dice: [1, 2], move: null })
  // Không tung: mua lô, sang ván mới. Không diễn: mới vào, lỡ nhiều lệnh, cùng phiên bản.
  expect(rollOf(state(), next({}))).toBeNull()
  expect(rollOf(state({ phase: 'ended', a: { position: 5 } }), next({ phase: 'lobby', lastRoll: [], a: { position: 0 } }))).toBeNull()
  expect(compare(null, state())).toBe('missed')
  expect(compare(state(), next({ stateVersion: 5, a: { position: 3 } }))).toBe('missed')
  expect(compare(state(), state())).toBe('same')
})

test('CN-19/AC-05: đúng tiếng cho từng việc, thu thuê phát khi quân tới nơi', () => {
  const heard = (prev: GameSnapshot, after: GameSnapshot, reduced = false) => {
    const roll = rollOf(prev, after)
    return cues(prev, after, typeof roll === 'string' ? null : roll, reduced)
  }
  const line = (reason: LogReason) => [{ seq: 4, from: 'a', to: 'b', amount: 10, reason, tile: 3 }]
  const names = (list: { sound: string }[]) => list.map((c) => c.sound)

  const rent = heard(state(), next({ lastRoll: [1, 2], a: { position: 3 }, log: line('rent') }))
  expect(names(rent)).toEqual(['roll', 'step', 'step', 'step', 'rent'])
  expect(rent.at(-1)!.at).toBe(3900 + 3 * 160)
  expect(names(heard(state(), next({ a: { position: 3 }, log: line('rent') }), true))).toEqual(['roll', 'rent'])

  expect(names(heard(state(), next({ log: line('buy') })))).toEqual(['buy'])
  expect(names(heard(state(), next({ log: line('takeover') })))).toEqual(['buy'])
  for (const reason of ['bankrupt', 'surrender', 'removed'] as const)
    expect(names(heard(state(), next({ log: line(reason), a: { bankrupt: true } })))).toEqual(['bankrupt'])
  expect(names(heard(state(), next({ phase: 'ended', log: line('bankrupt'), a: { bankrupt: true } })))).toEqual(['bankrupt', 'win'])
  const caught = state({ turn: 'a', turnStep: 'arrest', a: { position: 30 } })
  const jailed = next({ turn: 'a', turnStep: 'end', a: { position: 10, signalLost: true } })
  expect(heard(caught, jailed)).toEqual([{ sound: 'siren', at: 0, ms: rideMs(30) }])
  expect(heard(caught, jailed, true)).toEqual([])
  // Dòng nhật ký cũ và việc khác thì im lặng.
  expect(heard(state({ log: line('buy') as never }), next({ log: line('buy') as never }))).toEqual([])
  expect(heard(state(), next({ log: line('build') }))).toEqual([])
})
