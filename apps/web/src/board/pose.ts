import { Quaternion, Vector3 } from 'three'
import { tokenPlacement } from './layout'
import { DICE_MS, JUMP_MS, STEP_MS, type Move } from './motion'

// Tách khỏi `motion.ts` để gói màn đầu không kéo theo three (CN-17).

/** Đặt `target` vào chỗ của quân thứ `seat` sau `t` mili giây; trả true khi còn đang đi. */
export function placeMoving(target: Vector3, move: Move, seat: number, t: number): boolean {
  const walked = t - DICE_MS
  const k = Math.floor(walked / STEP_MS)
  const last = move.walk[move.walk.length - 1] ?? move.from
  const hop = (from: number, to: number, f: number, height: number) => {
    const a = tokenPlacement(from, seat)
    const b = tokenPlacement(to, seat)
    target.set(a.x + (b.x - a.x) * f, Math.sin(Math.PI * f) * height, a.z + (b.z - a.z) * f)
  }
  if (walked < 0) {
    hop(move.from, move.from, 0, 0)
    return true
  }
  if (k < move.walk.length) {
    hop(k === 0 ? move.from : move.walk[k - 1]!, move.walk[k]!, walked / STEP_MS - k, 0.16)
    return true
  }
  const jumped = (walked - move.walk.length * STEP_MS) / JUMP_MS
  if (move.jump !== null && jumped < 1) {
    hop(last, move.jump, jumped, 0.9)
    return true
  }
  hop(move.jump ?? last, move.jump ?? last, 0, 0)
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
