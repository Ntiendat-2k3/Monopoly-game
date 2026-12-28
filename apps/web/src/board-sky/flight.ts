import { CatmullRomCurve3, Vector3 } from 'three'
import { LENGTH, girth } from '../board-v2/dragonPose'
import { TOWARD } from '../board-v2/holy'
import { rayTo } from '../board-v2/shore'
import { shoreAt } from './isle'
import { N, show, smooth } from './show'

const { sin, cos, max, min, floor, PI } = Math
/** Người xem đứng ở góc này. */
export const VIEWER = Math.atan2(22, 14)
/** Hướng bay: thẳng ra xa người xem, về phía cổng trời. */
export const AHEAD = TOWARD.clone().negate()

/** Đá dưới đảo: phần của bán kính bờ còn lại ở độ sâu `y`. */
export const DEPTHS = [
  [-0.5, 1],
  [-1.4, 0.92],
  [-2.3, 0.76],
  [-3.2, 0.58],
  [-4.1, 0.42],
  [-5, 0.29],
  [-5.9, 0.18],
  [-6.8, 0.08],
  [-7.6, 0],
] as const
const wide = (a: number) => {
  const r = rayTo(a, 1)
  return r > 10.4 ? 10.4 + (r - 10.4) * 0.4 : r
}
export const rockAt = (a: number, y: number) => {
  let i = 0
  while (i < DEPTHS.length - 2 && y < DEPTHS[i + 1]![0]) i++
  const [p, q] = [DEPTHS[i]!, DEPTHS[i + 1]!],
    t = min(1, max(0, (y - p[0]) / (q[0] - p[0])))
  return wide(a) * (p[1] + (q[1] - p[1]) * t)
}

/** Đường đi đo sẵn: chỗ đứng và hướng lưng cách đều nhau. */
const STEP = 0.1
type Track = { p: Float32Array; u: Float32Array; n: number; at: (knot: number) => number }
const v = new Vector3()
function track(knots: Vector3[], back: (p: Vector3, d: number, marks: (knot: number) => number) => Vector3): Track {
  const c = new CatmullRomCurve3(knots, false, 'centripetal')
  c.arcLengthDivisions = 3000
  const total = c.getLength(),
    n = floor(total / STEP),
    p = new Float32Array((n + 1) * 3),
    u = new Float32Array((n + 1) * 3)
  for (let j = 0; j <= n; j++) c.getPointAt((j * STEP) / total, v).toArray(p, j * 3)
  const lengths = c.getLengths(),
    at = (knot: number) => lengths[Math.round((knot / (knots.length - 1)) * (lengths.length - 1))]!
  for (let j = 0; j <= n; j++) back(v.fromArray(p, j * 3), j * STEP, at).toArray(u, j * 3)
  // Hướng lưng đổi chỗ nào cũng êm.
  const w = 14,
    soft = new Float32Array(u.length)
  for (let j = 0; j <= n; j++)
    for (let k = 0; k < 3; k++) {
      let sum = 0
      for (let m = -w; m <= w; m++) sum += u[min(n, max(0, j + m)) * 3 + k]!
      soft[j * 3 + k] = sum / (2 * w + 1)
    }
  return { p, u: soft, n, at }
}
function look(t: Track, d: number, out: Vector3, from: Float32Array, straight: boolean) {
  const f = min(t.n - 0.001, max(0, d / STEP)),
    j = floor(f),
    k = f - j
  out.set(
    from[j * 3]! + (from[j * 3 + 3]! - from[j * 3]!) * k,
    from[j * 3 + 1]! + (from[j * 3 + 4]! - from[j * 3 + 1]!) * k,
    from[j * 3 + 2]! + (from[j * 3 + 5]! - from[j * 3 + 2]!) * k,
  )
  if (!straight) return out
  // Quá đầu đường thì đi thẳng tiếp.
  const over = d > t.n * STEP ? d / STEP - t.n : d < 0 ? d / STEP : 0
  if (over) {
    const e = over > 0 ? t.n - 1 : 0
    out.x += over * (from[e * 3 + 3]! - from[e * 3]!)
    out.y += over * (from[e * 3 + 4]! - from[e * 3 + 1]!)
    out.z += over * (from[e * 3 + 5]! - from[e * 3 + 2]!)
  }
  return out
}

/* ---------- Chín rồng trụ: trụ đứng xa đảo, rồng xoắn quanh trụ, xích giăng từ trụ về mép đảo ---------- */
export const K = 1.3
/** Chân trụ chìm trong mây; bán kính trụ. */
export const FOOT = -34,
  STOUT = 1.15
/** Hướng nhìn của góc toàn cảnh; trụ xếp theo hướng này cho có gần có xa. */
export const FRONT = (97 * PI) / 180
const near = new Vector3(cos(FRONT), 0, sin(FRONT)),
  right = new Vector3(sin(FRONT), 0, -cos(FRONT))
/** Lệch phải, gần (dương) hay xa (âm), độ cao đỉnh trụ. Trước thấp, sau cao: không che bàn và nhìn ra chiều sâu. */
const PLACES = [
  [8.6, 20.5, -4.2],
  [17.8, 6, 1.4],
  [21.5, -14, 5.6],
  [11.5, -31, 9.5],
  [-2, -40, 12.5],
  [-13, -29, 9],
  [-19.5, -12, 5.4],
  [-17.2, 7, 1.2],
  [-8.2, 21.5, -4.6],
] as const
export const pillarAt = PLACES.map(([x, z, top]) => right.clone().multiplyScalar(x).addScaledVector(near, z).setY(top))
/** Chỗ xích bắt vào mép đảo. */
export const anchorAt = pillarAt.map((c) => {
  const b = Math.atan2(c.z, c.x),
    axis = Math.round(b / (PI / 2)) * (PI / 2),
    a = axis + max(-0.33, min(0.33, b - axis)),
    r = shoreAt(a) - 0.35
  return new Vector3(cos(a) * r, -0.45, sin(a) * r)
})
const COIL = 1.95,
  PITCH = 5.4
const pillars = pillarAt.map((c, i) => {
  // Mặt quay về đảo như đang ghì xích.
  const inward = new Vector3(-c.x, 0, -c.z).normalize(),
    a = Math.atan2(-inward.z, -inward.x),
    turn = i % 2 ? 1 : -1,
    TOP = c.y
  const knots = [new Vector3(c.x, -110, c.z), new Vector3(c.x + COIL, -60, c.z)],
    low = -30,
    high = TOP - 0.9,
    TURNS = (high - low) / PITCH,
    PER = 10,
    all = Math.round(TURNS * PER)
  for (let j = 0; j <= all; j++) {
    const k = j / all,
      b = a + turn * (k - 1) * TURNS * 2 * PI
    knots.push(new Vector3(c.x + cos(b) * COIL, low + (high - low) * k, c.z + sin(b) * COIL))
  }
  const out = (d: number, y: number) =>
    c
      .clone()
      .addScaledVector(inward, d)
      .setY(TOP + y)
  // Hai tư thế chung khúc quấn trụ: gác cằm lên đỉnh trụ mà nghỉ, hoặc rướn cổ lên. Trụ thấp thì rướn cao hơn cho ngang tầm đảo.
  const E = knots.length - 1,
    L = max(3.7, 2.6 - TOP),
    up = inward
  const pose = (tail: Vector3[], fromEnd: number) => {
    const all = [...knots, ...tail],
      N = all.length - fromEnd
    return {
      ...track(all, (p, d, at) => {
        const r = new Vector3(p.x - c.x, 0, p.z - c.z).normalize(),
          free = smooth(at(E), at(E + 2) - 0.2, d)
        return r
          .multiplyScalar(1 - free)
          .addScaledVector(up, -0.3 * free)
          .add(new Vector3(0, free, 0))
      }),
      nape: N,
    }
  }
  const make = (tail: Vector3[], fromEnd: number) => {
    const t = pose(tail, fromEnd)
    return { ...t, base: t.at(E), long: t.at(t.nape) - t.at(E) }
  }
  return {
    rest: make([out(-2.35, 0.35), out(-1.85, 1.4), out(-0.4, 1.42), out(1.2, 1.0), out(3.2, 0.8)], 2),
    alert: make([out(-1.95, 0.9), out(-1.5, L * 0.62), out(-0.3, L), out(1.9, L - 0.1), out(4.6, L - 1.5)], 2),
  }
})
/** Còn dưới mây thì cả con nằm thấp trên đường chừng này. */
const HIDDEN = 62,
  other = new Vector3()
export function pillarPlace(i: number, s: number, time: number, out: Vector3, back?: Vector3) {
  const { rest, alert } = pillars[i]!,
    k = min(1, max(0, show.alert * 1.5 - ((i * 5) % N) * 0.06)),
    w = k * k * (3 - 2 * k),
    c = rest.long + (alert.long - rest.long) * w - s * K - HIDDEN * (1 - show.rise[i]!)
  look(rest, rest.base + c, out, rest.p, true)
  if (w > 0) out.lerp(look(alert, alert.base + c, other, alert.p, true), w)
  if (back) {
    look(rest, rest.base + c, back, rest.u, false)
    if (w > 0) back.lerp(look(alert, alert.base + c, other, alert.u, false), w)
  }
  const ph = i * 1.7,
    free = 1 - smooth(1.5, 5, s),
    sway = free * w * (1 - 0.7 * show.fire),
    breath = 0.05 * sin(time * 1.2 + ph) * smooth(0.6, 2.5, s) * free * (1 - w)
  out.x += 0.2 * sin(time * 0.8 + ph) * sway
  out.y += 0.22 * sin(time * 1.1 + ph) * sway + breath
  out.z += 0.16 * cos(time * 0.7 + ph) * sway
  return out
}

/* ---------- Rồng chính: đáy hồ → kéo đảo → lượn quanh → tế đàn ---------- */
/** Mặt bệ của ổ ấp giữa vườn. */
export const NEST_TOP = 0.8
/** Cỡ rồng: to lúc kéo đảo và lúc bay, gọn lại lúc quấn trụ để không che ô nào trên bàn. */
const BIG = 1.05,
  SMALL = 0.72
export const heroSize = () =>
  show.hero < 3
    ? BIG + (SMALL - BIG) * smooth(2.3, 2.9, show.hero)
    : show.flight
      ? SMALL + 0.2 * smooth(0.02, 0.2, show.fly) * (1 - smooth(0.6, 0.86, show.fly))
      : SMALL
const T = TOWARD
/** Bốn cạnh bàn rồng có thể nhìn về: dưới, trái, trên, phải. */
export const SIDES = [new Vector3(0, 0, 1), new Vector3(-1, 0, 0), new Vector3(0, 0, -1), new Vector3(1, 0, 0)] as const
const LAPS = 2.3
const polar = (a: number, r: number, y: number) => new Vector3(cos(a) * r, y, sin(a) * r)
/** Tư thế ấp trứng: thân cuộn từ ngoài vào trong quanh ổ, đầu gác lên mình, nhìn về `l`. Điểm áp chót là gáy. */
const endOf = (l: Vector3) => Math.atan2(l.z, l.x) - PI / 2,
  startOf = (l: Vector3) => endOf(l) - LAPS * 2 * PI
function coil(l: Vector3) {
  const a0 = startOf(l),
    out: Vector3[] = [],
    n = Math.round(LAPS * 11),
    side = polar(endOf(l), 1, 0)
  for (let j = 0; j <= n; j++) {
    const k = j / n
    out.push(polar(a0 + k * LAPS * 2 * PI, 2.5 - 0.98 * k, 0.42 + 0.86 * smooth(0.25, 1, k)))
  }
  const at = (x: number, d: number, y: number) => side.clone().multiplyScalar(x).addScaledVector(l, d).setY(y)
  out.push(at(1.5, 0.62, 1.62), at(1.12, 1.3, 1.86), at(0.45, 2.5, 1.6))
  return out
}
/** Vòng lượn rồi hạ xuống: từ góc `a`, bán kính `r`, cao `y` tới đúng đầu vòng quấn của hướng nhìn `l`. */
function descend(a: number, r0: number, y0: number, r: number, y: number, l: Vector3, turns = 0) {
  const land = startOf(l),
    swoop = 1.5 * PI,
    whole = 2 * PI,
    span = (((land - swoop - a) % whole) + whole) % whole,
    sweep = (span < 3.6 ? span + whole : span) + turns * whole,
    out: Vector3[] = [],
    n = Math.round(sweep / 0.42)
  for (let j = 1; j <= n; j++) {
    const k = j / n,
      e = smooth(0, 0.4, k)
    out.push(polar(a + sweep * k, r0 + (r - r0) * e, y0 + (y - y0) * e + 0.7 * sin(k * 9)))
  }
  // Khép vòng vào trong, qua trên nóc phố, rồi xoắn quanh trụ mà xuống.
  for (let j = 1; j < 13; j++) {
    const k = j / 13,
      e = smooth(0, 0.5, k)
    out.push(polar(a + sweep + swoop * k, r + (2.5 - r) * e, k < 0.5 ? y + (4.6 - y) * smooth(0, 0.5, k) : 4.6 - 4.15 * smooth(0.45, 1, k)))
  }
  return out
}
/** Hướng lưng: quấn trụ thì lưng quay ra ngoài, ở cổ thì ra sau đầu, đang bay thì lên trời. */
function backs(perches: { first: number; perch: number; l: Vector3 }[], extra?: (u: Vector3, d: number, at: (k: number) => number) => void) {
  return (p: Vector3, d: number, at: (k: number) => number) => {
    const u = new Vector3(0, 1, 0)
    for (const { first, perch } of perches) {
      const on = (first > 0 ? smooth(at(first) - 2, at(first) + 1, d) : 1) * (1 - smooth(at(perch - 2) - 1, at(perch), d))
      if (on <= 0) continue
      u.set(0, 1 - on * 0.3, 0).addScaledVector(new Vector3(p.x, 0, p.z).normalize(), on * 0.6)
    }
    extra?.(u, d, at)
    return u.normalize()
  }
}
const hero = (() => {
  const F = (d: number, y: number) => AHEAD.clone().multiplyScalar(d).setY(y)
  // Trồi lên giữa hồ, ngả đầu ra phía cổng trời, bay ra trước đảo mà kéo; xong việc thì lượn về quấn trụ.
  const pre: Vector3[] = [
    new Vector3(0, -90, 0),
    new Vector3(0, -40, 0),
    new Vector3(0, -9, 0),
    new Vector3(0, 0, 0),
    F(-0.6, 4.6),
    F(0.2, 8.4),
    F(3.4, 10.6),
    F(8, 11),
    F(15, 10.2),
    F(23, 10.4),
    F(31, 12),
    F(36, 13.2),
  ]
  const haul = 7,
    tug = 10,
    l = SIDES[0],
    knots = [...pre, ...descend(VIEWER + PI + 0.12, 37, 13.4, 13, 9.5, l)],
    first = knots.length
  knots.push(...coil(l))
  const perch = knots.length - 2
  const t = track(
    knots,
    backs([{ first, perch, l }], (u, d, at) => {
      const lift = 1 - smooth(at(haul - 3), at(haul), d)
      u.lerp(AHEAD.clone().negate(), lift)
    }),
  )
  return { ...t, haul, tug, a: t.at(first), b: t.at(perch) }
})()
const [DEEP, HAUL, TUG, PERCH] = [hero.at(2) - 1, hero.at(hero.haul), hero.at(hero.tug), hero.b]
/** Một chuyến thưởng hay phạt: rời trụ, bay quanh đảo, hạ xuống quấn trụ lại, đầu nhìn về cạnh mới. */
type Flight = Track & { from: number; to: number; land: number }
let trip: Flight | null = null
export function plan(kind: 'thuong' | 'phat', from: number, to: number) {
  const l = SIDES[from]!,
    m = SIDES[to]!,
    a = Math.atan2(l.z, l.x),
    high = kind === 'thuong'
  const knots = coil(l),
    perch = knots.length - 2
  knots.pop()
  knots.push(l.clone().multiplyScalar(3.9).setY(3.6), polar(a + 0.14, 6.8, high ? 7 : 5.4), polar(a + 0.45, 10.4, high ? 9.6 : 5))
  knots.push(...descend(a + 0.5, 10.6, high ? 9.6 : 4.8, high ? 12.6 : 9.6, high ? 9 : 3.1, m))
  const first = knots.length
  knots.push(...coil(m))
  const perch2 = knots.length - 2
  const t = track(
    knots,
    backs([
      { first: 0, perch, l },
      { first, perch: perch2, l: m },
    ]),
  )
  trip = { ...t, from: t.at(perch), to: t.at(perch2), land: t.at(first) }
}
export const ground = () => {
  trip = null
}
export const tripLength = () => (trip ? trip.to - trip.from : 0)
/** `show.hero`: 0 đáy hồ, 1 vươn khỏi mặt hồ, 2 bay phía trước kéo đảo, 3 quấn trụ. `show.fly`: 0 tới 1 trong một chuyến thưởng phạt. */
export function heroPlace(s: number, time: number, out: Vector3, back?: Vector3) {
  const h = show.hero,
    t: Track = trip && h >= 3 ? trip : hero,
    nape =
      t === trip
        ? trip!.from + (trip!.to - trip!.from) * show.fly
        : h < 1
          ? DEEP + (HAUL - DEEP) * h
          : h < 2
            ? HAUL + (TUG - HAUL) * (h - 1)
            : TUG + (PERCH - TUG) * (h - 2)
  // Kéo nặng thì cả thân giật lên từng nhịp.
  const d = nape - s * heroSize() + 0.45 * show.pull * sin(time * 2.6)
  look(t, d, out, t.p, true)
  if (back) look(t, d, back, t.u, false)
  // Khúc đang ở ngoài trời thì uốn sóng như bơi trong gió; khúc quấn trụ thì nằm yên.
  const away =
    t === trip
      ? smooth(trip!.from + 3, trip!.from + 14, d) * (1 - smooth(trip!.land - 26, trip!.land - 14, d))
      : smooth(HAUL + 1, HAUL + 13, d) * (1 - smooth(hero.a - 26, hero.a - 14, d))
  const w = smooth(0.5, 7, s) * away,
    ph = s * 0.42 - time * 2.3,
    r = Math.hypot(out.x, out.z) + 0.01,
    wide = t === trip || h > 2 ? smooth(2, 2.15, t === trip ? 3 : h) : 0
  // Lúc kéo thì uốn sang hai bên hướng bay, lúc lượn thì uốn ra vào quanh đảo.
  const sx = -T.z * (1 - wide) + (out.x / r) * wide,
    sz = T.x * (1 - wide) + (out.z / r) * wide
  out.x += 1.1 * w * sin(ph) * sx
  out.z += 1.1 * w * sin(ph) * sz
  out.y += 0.8 * w * cos(ph * 0.8)
  const still = h < 1.6 ? 0.14 * smooth(0.8, 5, s) * (1 - away) : 0
  out.x += still * sin(s * 0.55 - time * 2.2)
  out.z += still * cos(s * 0.55 - time * 2.2)
  out.y += show.bob * (1 - smooth(3, 13, s))
  // Đậu rồi thì đầu đưa nhẹ, thân phập phồng.
  const rest = calm() * (1 - smooth(2, 6, s))
  out.x += 0.07 * rest * sin(time * 0.6)
  out.y += 0.05 * rest * sin(time * 1.1)
  return out
}
/** Đang quấn trụ yên tới đâu. */
export const calm = () => (show.hero < 3 ? smooth(2.94, 3, show.hero) : show.flight ? 1 - smooth(0, 0.05, show.fly) + smooth(0.95, 1, show.fly) : 1)
export { LENGTH, girth }
