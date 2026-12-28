import { Quaternion, Vector3 } from 'three'
import { DICE_MS, JUMP_MS, STEP_MS, type Move } from './motion'
import type { Spot } from './layout'
import { AIR_MS, BED, BED_BACK, GET_IN_MS, GET_OUT_MS, carAt, chopperAt, rideMs } from './ride'

// Tách khỏi `motion.ts` để gói màn đầu không kéo theo three (CN-17).

/**
 * Đặt `target` vào chỗ của quân sau `t` mili giây; trả true khi còn đang đi. `from` là chỗ đứng lúc bắt đầu,
 * `spot` là chỗ đứng ở mỗi ô đi qua, `end` là chỗ đứng khi dừng hẳn.
 */
export function placeMoving(target: Vector3, move: Move, from: Spot, spot: (tile: number) => Spot, end: Spot, t: number): boolean {
  const walked = t - DICE_MS
  const steps = move.walk.length
  const k = Math.floor(walked / STEP_MS)
  const at = (i: number) => (i < 0 ? from : i === steps - 1 && move.jump === null ? end : spot(move.walk[i]!))
  const hop = (a: Spot, b: Spot, f: number, height: number) => target.set(a.x + (b.x - a.x) * f, (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * f + Math.sin(Math.PI * f) * height, a.z + (b.z - a.z) * f)
  if (walked < 0) {
    hop(from, from, 0, 0)
    return true
  }
  if (k < steps) {
    hop(at(k - 1), at(k), walked / STEP_MS - k, 0.24)
    return true
  }
  const jumped = (walked - steps * STEP_MS) / JUMP_MS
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
