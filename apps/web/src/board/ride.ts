import { SIGNAL_LOST_TILE } from '@benden/rules'
import { TILE_DEPTH, onTile } from './layout'

/*
 * Xe cảnh sát chở quân ra ô 10 (YC-91). Đường nhựa là hình vuông sát mép trong các ô, có nhánh rẽ vào cổng tù.
 * Không dùng three: `motion.ts` cần biết xe chạy bao lâu.
 */

type Spot = { x: number; z: number }

/** Từ tâm bàn tới tim đường, và bề rộng đường. */
export const ROAD = 4.24
export const ROAD_WIDTH = 0.4
/** Nhánh từ góc đường vào cổng tù. */
export const GATE = 0.5

const SIDE = 2 * ROAD
const LOOP = 4 * SIDE
/** Chỗ quân đứng trên thùng xe: cao bao nhiêu, lùi sau tâm xe bao nhiêu. */
export const BED = 0.17
export const BED_BACK = 0.2
export const GET_IN_MS = 350
export const GET_OUT_MS = 400

/** Điểm trên đường, tính từ góc ô 00 theo chiều quân đi. */
export function onLoop(s: number): Spot {
  const d = ((s % LOOP) + LOOP) % LOOP
  const k = d % SIDE
  switch (Math.floor(d / SIDE)) {
    case 0: return { x: ROAD - k, z: ROAD }
    case 1: return { x: -ROAD, z: ROAD - k }
    case 2: return { x: -ROAD + k, z: -ROAD }
    default: return { x: ROAD, z: -ROAD + k }
  }
}

/** Chỗ xe đón ở mép ô `tile`, và quãng đường tới góc ô 10 (dương là theo chiều quân đi, chọn chiều ngắn hơn). */
function trip(tile: number): { start: number; length: number } {
  const side = Math.floor(tile / 10)
  const p = onTile(tile, 0, -TILE_DEPTH / 2)
  const clamp = (v: number) => Math.min(ROAD, Math.max(-ROAD, v))
  const along = [ROAD - clamp(p.x), ROAD - clamp(p.z), ROAD + clamp(p.x), ROAD + clamp(p.z)][side]!
  const start = side * SIDE + along
  const ahead = (SIDE - start + LOOP) % LOOP
  return { start, length: ahead <= LOOP / 2 ? ahead : ahead - LOOP }
}

const driveMs = (tile: number) => 700 + Math.abs(trip(tile).length) * 130

/** Từ lúc quân nhảy lên xe tới lúc đứng ở ô 10. */
export const rideMs = (tile: number) => GET_IN_MS + driveMs(tile) + GET_OUT_MS

/** Xe ở đâu, quay hướng nào sau `t` mili giây; `drive` từ 0 (đang đón) tới 1 (tới cổng). */
export function carAt(tile: number, t: number): Spot & { heading: number; drive: number } {
  const { start, length } = trip(tile)
  const sign = Math.sign(length) || 1
  const run = Math.abs(length)
  const total = run + GATE
  const drive = Math.min(1, Math.max(0, (t - GET_IN_MS) / driveMs(tile)))
  const at = (d: number): Spot => {
    const p = onLoop(start + sign * Math.min(d, run))
    const turn = Math.max(0, d - run) * Math.SQRT1_2
    return { x: p.x - turn, z: p.z + turn }
  }
  // Chạy êm lúc đi và lúc dừng; đầu và đuôi xe cách tâm một chút nên vào cua thì xoay dần.
  const eased = drive * drive * (3 - 2 * drive) * total
  const back = at(Math.max(0, eased - 0.2))
  const front = at(Math.min(total, eased + 0.2))
  return { x: (back.x + front.x) / 2, z: (back.z + front.z) / 2, heading: Math.atan2(front.x - back.x, front.z - back.z), drive }
}

export const isRide = (from: number, to: number) => to === SIGNAL_LOST_TILE && from !== to
