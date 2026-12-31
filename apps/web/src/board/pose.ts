import { Quaternion, Vector3 } from 'three'
import { CROSS_MS, DICE_MS, JUMP_MS, STEP_MS, walkMs, type Move } from './motion'
import { ROAD_Z, type Spot } from './layout'
import { AIR_MS, BED, BED_BACK, GET_IN_MS, GET_OUT_MS, carAt, chopperAt, rideMs } from './ride'

// Tách khỏi `motion.ts` để gói màn đầu không kéo theo three (CN-17).

/** Lối quân đi trên đường trước đình: sát mép sân, chừa phần đường còn lại cho đoàn múa. */
const LANE_Z = ROAD_Z[1] - 0.6
/** Đi hết chừng này nhịp nhún trên đường. */
const CROSS_HOPS = 9
/** Quân qua đường gần nhất: lúc nào, đi được bao nhiêu phần, đang ở đâu, quay hướng nào, nhảy cao bao nhiêu. Từ mùng Một có lân cõng (`ridden`): cảnh Tết đọc ở đây để đặt con lân dưới chân quân. */
export const passing = { ridden: false, at: -Infinity, f: 0, x: 0, z: 0, turn: 0, hop: 0 }
/** Lưng lân cao chừng này. */
const BACK = 0.74
const ease = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
/** Từ ô 39 lên đường, sang phải, xuống ô 00 (CN-42); `f` từ 0 tới 1. */
export function crossAt(from: Spot, to: Spot, f: number): Spot {
  const [up, over, down] = [from.z - LANE_Z, Math.abs(to.x - from.x), to.z - LANE_Z]
  const total = up + over + down
  const at = (d: number): Spot =>
    d < up ? { x: from.x, z: from.z - Math.max(0, d) } : d < up + over ? { x: from.x + Math.sign(to.x - from.x) * (d - up), z: LANE_Z } : { x: to.x, z: LANE_Z + Math.min(down, d - up - over) }
  // Lấy giữa một điểm phía sau và một điểm phía trước thì góc cua thành đường lượn.
  const [d, near] = [f * total, 0.5 * Math.min(1, f * 12, (1 - f) * 12)]
  const [a, b] = [at(d - near), at(d + near)]
  return { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: 0.12 * Math.abs(Math.sin(f * Math.PI * CROSS_HOPS)) }
}

/**
 * Đặt `target` vào chỗ của quân sau `t` mili giây; trả true khi còn đang đi. `from` là chỗ đứng lúc bắt đầu,
 * `spot` là chỗ đứng ở mỗi ô đi qua, `end` là chỗ đứng khi dừng hẳn.
 */
export function placeMoving(target: Vector3, move: Move, from: Spot, spot: (tile: number) => Spot, end: Spot, t: number): boolean {
  const walked = t - DICE_MS
  const steps = move.walk.length
  // Chặng qua đường trước đình dài hơn các bước khác.
  const { cross = steps } = move
  const past = walked - walkMs(move, cross)
  const crossing = cross < steps && past >= 0 && past < CROSS_MS
  const k = past < 0 || cross === steps ? Math.floor(walked / STEP_MS) : crossing ? cross : Math.floor((walked - CROSS_MS + STEP_MS) / STEP_MS)
  const at = (i: number) => (i < 0 ? from : i === steps - 1 && move.jump === null ? end : spot(move.walk[i]!))
  const hop = (a: Spot, b: Spot, f: number, height: number) => target.set(a.x + (b.x - a.x) * f, (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * f + Math.sin(Math.PI * f) * height, a.z + (b.z - a.z) * f)
  if (walked < 0) {
    hop(from, from, 0, 0)
    return true
  }
  if (crossing) {
    const f = past / CROSS_MS
    const { x, y = 0, z } = crossAt(at(k - 1), at(k), f)
    const [behind, ahead] = [f - 0.02, f + 0.02].map((v) => crossAt(at(k - 1), at(k), Math.min(1, Math.max(0, v)))) as [Spot, Spot]
    const [up, down] = [ease(0.03, 0.12, f), ease(0.88, 0.98, f)]
    const hop = 0.42 * Math.max(0, Math.sin(f * Math.PI * 5)) * ease(0.18, 0.26, f) * (1 - ease(0.78, 0.86, f))
    Object.assign(passing, { at: performance.now(), f, x, z, hop, turn: Math.atan2(ahead.x - behind.x, ahead.z - behind.z) })
    target.set(x, passing.ridden ? (BACK + hop) * up * (1 - down) + 0.35 * Math.sin(Math.PI * up) + 0.35 * Math.sin(Math.PI * down) : y, z)
    return true
  }
  if (k < steps) {
    hop(at(k - 1), at(k), (walked - walkMs(move, k)) / STEP_MS, 0.24)
    return true
  }
  const jumped = (walked - walkMs(move, steps)) / JUMP_MS
  if (move.jump !== null && jumped < 1) {
    hop(at(steps - 1), end, jumped, 1.4)
    return true
  }
  hop(end, end, 0, 0)
  return false
}

/** Quân đi xe ra ô 10: nhảy lên thùng xe, theo xe tới cổng, nhảy xuống `end`. `t` tính từ lúc bấm Đi, `scale` là cỡ xe; trả true khi còn đang đi. */
export function placeRiding(target: Vector3, tile: number, from: Spot, end: Spot, t: number, scale: number): boolean {
  const total = rideMs(tile)
  if (t >= total) {
    target.set(end.x, 0, end.z)
    return false
  }
  const car = carAt(tile, t)
  const seat = { x: car.x - Math.sin(car.heading) * BED_BACK * scale, z: car.z - Math.cos(car.heading) * BED_BACK * scale }
  const bed = BED * scale
  const hop = (a: Spot, b: Spot, f: number, low: number, high: number) =>
    target.set(a.x + (b.x - a.x) * f, low + (high - low) * f + Math.sin(Math.PI * f) * 0.5, a.z + (b.z - a.z) * f)
  if (t < GET_IN_MS) hop(from, seat, Math.max(0, t) / GET_IN_MS, 0, bed)
  else if (t < total - GET_OUT_MS) target.set(seat.x, bed, seat.z)
  else hop(seat, end, (t - total + GET_OUT_MS) / GET_OUT_MS, bed, 0)
  return true
}

/** Quân được trực thăng cẩu ra ô 10: treo dưới dây, không ngồi lên đâu. Trả true tới khi trực thăng bay khuất. */
export function placeLifted(target: Vector3, from: Spot, end: Spot, t: number): boolean {
  const { x, y, z } = chopperAt(from, end, Math.max(0, t))
  target.set(x, y, z)
  if (t < AIR_MS) return true
  target.set(end.x, end.y ?? 0, end.z)
  return false
}

/** Mặt xúc xắc nằm về phía nào của khối; hai mặt đối nhau cộng lại bằng 7. */
export const FACES: Readonly<Record<number, readonly [number, number, number]>> = {
  1: [0, 1, 0],
  2: [0, 0, 1],
  3: [1, 0, 0],
  4: [-1, 0, 0],
  5: [0, 0, -1],
  6: [0, -1, 0],
}

const UP = new Vector3(0, 1, 0)
const turn = new Quaternion()
const axis = new Vector3()

/** Hướng của xúc xắc khi đã dừng: mặt `value` ngửa lên, xoay lệch `yaw` cho tự nhiên. */
export function restingFace(target: Quaternion, value: number, yaw: number): Quaternion {
  target.setFromUnitVectors(axis.set(...FACES[value]!), UP)
  return target.premultiply(turn.setFromAxisAngle(UP, yaw))
}
