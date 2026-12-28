import { SIGNAL_LOST_TILE } from '@benden/rules'
import { TILE_DEPTH, onTile, type Spot } from './layout'

/*
 * Xe cảnh sát chở quân ra ô 10 (YC-91). Đường nhựa là hình vuông sát mép trong các ô, có nhánh rẽ vào cổng tù.
 * Không dùng three: `motion.ts` cần biết xe chạy bao lâu.
 */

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

/*
 * Đảo vỡ rồi thì đường đứt: trực thăng tới thả dây, kéo quân lên, bay thẳng qua khe nước, thả xuống ô 10 rồi bay đi (YC-175).
 */
const COME = 800
const HOIST = 400
const FLY = 1650
const LOWER = 450
const LEAVE = 500
export const AIR_MS = COME + HOIST + FLY + LOWER + LEAVE
/** Treo cao chừng này: qua khỏi nóc khách sạn. */
const HIGH = 1.5
/** Hiện ra và bay mất ở cách quân chừng này. */
const AWAY = 8

/** Từ lúc quân lên xe (hay `air`: từ lúc trực thăng bay tới) tới lúc đứng ở ô 10. */
export const rideMs = (tile: number, air = false) => (air ? AIR_MS : GET_IN_MS + driveMs(tile) + GET_OUT_MS)

const ease = (v: number) => {
  const k = Math.min(1, Math.max(0, v))
  return k * k * (3 - 2 * k)
}

/**
 * Trực thăng sau `t` mili giây. `x`, `z`, `y`: chân quân ở đâu, treo cao bao nhiêu; `ahead`: trực thăng còn cách chỗ ngay trên đầu quân
 * bao xa theo hướng bay (âm là đang tới); `rise`: bay cao hơn lúc treo quân bao nhiêu; `pitch`: chúi mũi; `rope`: dây đang thả.
 */
export function chopperAt(from: Spot, end: Spot, t: number): { x: number; z: number; y: number; heading: number; ahead: number; rise: number; pitch: number; rope: boolean } {
  const come = Math.min(1, Math.max(0, t / COME))
  const gone = Math.min(1, Math.max(0, (t - AIR_MS + LEAVE) / LEAVE))
  const flown = (t - COME - HOIST) / FLY
  const k = ease(flown)
  const ground = (from.y ?? 0) + ((end.y ?? 0) - (from.y ?? 0)) * k
  const y = ground + HIGH * ease((t - COME) / HOIST) * (1 - ease((t - AIR_MS + LEAVE + LOWER) / LOWER))
  const still = (1 - come) ** 2
  return {
    x: from.x + (end.x - from.x) * k,
    z: from.z + (end.z - from.z) * k,
    y,
    heading: Math.atan2(end.x - from.x, end.z - from.z),
    ahead: AWAY * (gone ** 2 - still),
    rise: 2.4 * still + 3 * gone ** 2,
    // Tăng tốc thì chúi mũi, sắp dừng thì ngóc lên.
    pitch: 0.3 * (gone > 0 ? gone : come < 1 ? -(1 - come) : flown > 0 && flown < 1 ? Math.sin(flown * Math.PI * 2) : 0),
    rope: t >= COME && gone === 0,
  }
}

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
