import { LENGTH, type Point } from './dragonPose'
import { smooth } from './shore'

/*
 * Rồng bay (CN-39): phá nước cạnh đảo, xoắn ốc lên trời, lượn vòng, rồi vút lên đỉnh và lao thẳng xuống giữa hồ. Không vẽ gì ở đây.
 */

const { sin, cos, PI, min, max, hypot, atan2 } = Math
const TAU = PI * 2
/** Vòng lượn trên trời: bán kính, độ cao. Cỡ cả con lúc bay. */
const RING = 9.5
const HIGH = 15
const SIZE = 1.35
const AROUND = TAU * RING

type Knot = readonly [number, number, number]
function track(points: readonly Knot[]) {
  const far = [0]
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1]!, points[i]!]
    far.push(far[i - 1]! + hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]))
  }
  return {
    far,
    at(d: number, out: Point) {
      let low = 0
      let high = points.length - 1
      while (high - low > 1) {
        const middle = (low + high) >> 1
        if (far[middle]! <= d) low = middle
        else high = middle
      }
      const t = (d - far[low]!) / (far[high]! - far[low]!)
      const [a, b] = [points[low]!, points[high]!]
      out.x = a[0] + (b[0] - a[0]) * t
      out.y = a[1] + (b[1] - a[1]) * t
      out.z = a[2] + (b[2] - a[2]) * t
    },
  }
}

/** Chỗ rồng phá nước phóng lên. */
const BREACH_AT = 0.35 * PI
const BREACH = 12.6
export const BREACH_SPOT = [cos(BREACH_AT) * BREACH, sin(BREACH_AT) * BREACH] as const

const climb = (() => {
  const turns = 1.1
  const [x, z] = BREACH_SPOT
  const points: Knot[] = [[x, -90, z]]
  for (let y = -6; y < -1.2; y += 0.4) points.push([x, y, z])
  const surface = points.length - 1
  for (let i = 0; i <= 160; i++) {
    const t = i / 160
    const a = BREACH_AT + turns * TAU * t ** 1.35
    const r = BREACH + (RING - BREACH) * smooth(0, 1, t)
    points.push([cos(a) * r, -1.2 + (HIGH + 1.2) * (1 - (1 - t) ** 1.6), sin(a) * r])
  }
  const ring = points.length - 1
  for (let i = 1; i <= 400; i++) {
    const a = BREACH_AT + turns * TAU + (i / 100) * TAU
    points.push([cos(a) * RING, HIGH, sin(a) * RING])
  }
  const path = track(points)
  return { ...path, surface: path.far[surface]!, ring: path.far[ring]! }
})()

const dive = (() => {
  const points: Knot[] = []
  for (let i = 0; i <= 110; i++) {
    const a = (i / 100) * TAU
    points.push([cos(a) * RING, HIGH, sin(a) * RING])
  }
  for (let i = 1; i <= 70; i++) {
    const t = i / 70
    const a = 1.1 * TAU + 0.62 * TAU * t
    const r = RING * (1 - smooth(0, 1, t)) + 0.66 * sin(t * PI)
    points.push([cos(a) * r, HIGH + (11 * sin(t * PI * 0.62)) / sin(PI * 0.62) - (t > 0.8 ? 8 * (t - 0.8) ** 1.5 : 0), sin(a) * r])
  }
  const [x, top, z] = points[points.length - 1]!
  for (let y = top - 0.5; y > -8; y -= 0.5) points.push([x * smooth(0, top, y) + 0.5 * sin(y * 0.4), y, z * smooth(0, top, y) + 0.5 * cos(y * 0.4)])
  const [ex, , ez] = points[points.length - 1]!
  points.push([ex, -120, ez])
  const path = track(points)
  const peak = path.far[180]!
  const at: Point = { x: 0, y: 9, z: 0 }
  let sea = peak
  while (at.y > -0.1) {
    sea += 0.2
    path.at(sea, at)
  }
  return { ...path, from: path.far[104]!, peak, sea }
})()

/** Nửa sau của thân dồn ngắn lại lúc bay. */
const squeeze = (s: number) => (s < 12 ? s : 12 + (s - 12) * 0.72)
const BODY = squeeze(LENGTH) * SIZE
/** Lao xuống: lấy đà trên cao, đầu chạm nước, rồi thân trôi theo nhanh cỡ này. */
const GATHER = 0.95
export const HIT = 1.7
const FALL = 44

const at: Point = { x: 0, y: 0, z: 0 }
let way: 'climb' | 'dive' = 'climb'
let gone = 0
let turn = 0
let time = 0

export const flight = {
  /** Đang bay: `Dragon` vẽ theo đây thay cho `dragonSwim`. */
  on: false,
  lean: { x: -0.25, z: -0.4 },
  state: { visible: true, jaw: 0.3, mode: 'flight' as const, rage: 1, size: SIZE, lid: 0, breath: 0, wake: 0, adrift: 1 },
  place(s: number, out: Point) {
    const path = way === 'climb' ? climb : dive
    path.at(max(0.01, gone - squeeze(max(0, s)) * SIZE - min(0, s) * SIZE), out)
    const [c, k, x, z] = [cos(turn), sin(turn), out.x, out.z]
    out.x = x * c - z * k
    out.z = x * k + z * c
    // Thân lượn sóng, đầu thì vững.
    out.y += 0.35 * smooth(-1, 5, out.y) * smooth(0, 14, s) * sin(s * 0.55 - time * 3.2)
  },
  /** Phóng lên từ dưới nước. */
  rise() {
    flight.on = true
    way = 'climb'
    gone = climb.surface - 4
    turn = 0
  },
  fly(dt: number) {
    time += dt
    const high = smooth(climb.ring - 30, climb.ring, gone)
    gone += dt * (15 + 19 * (1 - smooth(climb.ring - 25, climb.ring + 8, gone)))
    if (gone > climb.ring + 3 * AROUND) gone -= AROUND
    flight.state.jaw = 0.25 + 0.4 * (1 - high)
  },
  /** Bắt đầu lao, nối tiếp từ chỗ đầu đang ở. */
  aim() {
    const was = flight.angle(0)
    way = 'dive'
    gone = dive.from
    turn = 0
    turn = was - flight.angle(0)
  },
  /** Lao được `t` giây. */
  drop(t: number, dt: number) {
    time += dt
    if (t < GATHER) gone = dive.from + (dive.peak - dive.from) * (0.55 * (t / GATHER) + 0.45 * (t / GATHER) ** 2)
    else if (t < HIT) {
      const u = (t - GATHER) / (HIT - GATHER)
      gone = dive.peak + (dive.sea - dive.peak) * (0.45 * u + 0.55 * u ** 2)
    } else gone = dive.sea + FALL * (t - HIT)
    flight.state.jaw = 0.62
    flight.on = t < HIT + (BODY + 6) / FALL
  },
  /** Khúc thân `s` đang ở góc nào quanh đảo. */
  angle(s: number) {
    flight.place(s, at)
    return atan2(at.z, at.x)
  },
  /** Đang lượn trên đảo: bóng rồng quét qua mặt đất. */
  circling: () => flight.on && way === 'climb' && gone > climb.ring - 30,
}
