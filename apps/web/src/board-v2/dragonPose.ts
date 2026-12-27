import { CatmullRomCurve3, Vector3 } from 'three'
import { WATER_Y, landHeight, mix, rayTo, shore, smooth } from './shore'
import { spread } from './split'

/*
 * Tư thế rồng quanh đảo (YC-157): ngủ thì đầu và một tay gác lên mỏm cát sau đảo, thân ôm trọn vòng đảo, chót đuôi vòng lại sau
 * gáy; thức thì dựng cổ lên; lặn thì trườn khỏi mỏm cát, vồng qua mặt nước rồi cắm xuống. Thân đo bằng `s` như `dragonSwim.ts`.
 */

const { sin, cos, max, min, PI, exp, floor, hypot } = Math
export type Point = { x: number; y: number; z: number }

/** Nằm quanh đảo thì cả con to gấp chừng này; lên hồ thì cỡ thường, vừa lòng hồ. */
export const SIZE = 1.75

const curve = (points: readonly (readonly [number, number, number])[], divisions = 400) => {
  const c = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal')
  c.arcLengthDivisions = divisions
  return c
}

/** Đường nằm, từ trước mõm ra tới chót đuôi. */
const lie = (() => {
  const p: [number, number, number][] = [[6.6, 0, -8.15], [5.5, 0, -8.5], [4.4, 0, -8.85], [2.6, 0, -9.35], [0.6, 0, -9.85], [-1.6, 0, -10.4], [-3.9, 0, -10.75], [-5.9, 0, -10.95]]
  for (let a = -0.7; a > -2.17; a -= 0.035) {
    const t = a * PI
    const w = ((t % (2 * PI)) + 2 * PI) % (2 * PI)
    // Uốn ra vào; phình ra ở cầu tàu và hai chiếc thuyền.
    const r = rayTo(w, 2.35 + 0.4 * sin(w * 5 + 0.6) + 0.16 * sin(w * 8) + 1.05 * exp(-(((w - 1.95) / 0.3) ** 2)) + 0.5 * exp(-(((w - 1.2) / 0.25) ** 2)))
    p.push([cos(t) * r, 0, sin(t) * r])
  }
  p.push([9.4, 0, -8.2], [8.3, 0, -10.1], [6.6, 0, -11.4], [4.7, 0, -11.95], [2.9, 0, -11.9])
  return curve(p, 1600)
})()
const TOTAL = lie.getLength()
/** Gáy cách điểm đầu đường chừng này. */
const NAPE_AT = 2.1
export const LENGTH = (TOTAL - NAPE_AT) / SIZE

/** Bán kính thân ở quãng `s`, cỡ thường. */
export const girth = (s: number) => {
  const t = s / LENGTH
  return mix(0.375, 0.52, smooth(0.02, 0.22, t)) * (1 - 0.985 * smooth(0.55, 1, t) ** 0.95)
}

const v = new Vector3()
/** Trên cát thì tựa bụng xuống, dưới nước thì lưng nhấp nhô. */
function lying(s: number): Point {
  lie.getPointAt(min(1, max(0, (NAPE_AT + s * SIZE) / TOTAL)), v)
  const p = s * SIZE
  const d = shore(v.x, v.z)
  const land = smooth(1.1, -0.5, d)
  const r = max(0.05, girth(s))
  const swim = WATER_Y - 0.16 + 0.36 * sin(p * 0.5 + 0.7 * sin(p * 0.19) + 1.1) + 0.75 * SIZE * (0.5 - r) * smooth(12, 26, s)
  return { x: v.x, z: v.z, y: mix(swim, landHeight(min(d, 0)) + 0.02 + max(r * SIZE * 0.84, 0.6 * smooth(3, 1.5, s)), land) }
}
/** Chỗ nằm không đổi nên tính một lần, lúc vẽ chỉ tra bảng. */
const [FIRST, STEP] = [-1.5, 0.05]
const LYING = Array.from({ length: Math.ceil((LENGTH + 0.5 - FIRST) / STEP) }, (_, i) => lying(FIRST + i * STEP))
export function asleep(s: number, out: Point) {
  const f = min(LYING.length - 1.001, max(0, (s - FIRST) / STEP))
  const [a, b, t] = [LYING[floor(f)]!, LYING[floor(f) + 1]!, f - floor(f)]
  out.x = mix(a.x, b.x, t)
  out.y = mix(a.y, b.y, t)
  out.z = mix(a.z, b.z, t)
}
const spot = (s: number): Point => {
  const p = { x: 0, y: 0, z: 0 }
  asleep(s, p)
  return p
}

/** Thức: cổ dựng lên từ quãng này, đầu cao trên mỏm cát, nhìn về phía người chơi. */
const LIFT = 2.9
const [base, before] = [spot(LIFT), spot(LIFT + 0.5)]
const rear = curve([[before.x, before.y, before.z], [base.x, base.y, base.z], [0.35, 1.05, -10.05], [0.95, 1.75, -9.9], [1.5, 2.35, -9.3], [2.25, 2.55, -8.45], [2.95, 2.2, -7.6]])
const rearLength = rear.getLength()
const near = hypot(before.x - base.x, before.y - base.y, before.z - base.z) / rearLength
const last = 1 - 1.25 / rearLength

/** Lặn: từ quãng này của chỗ nằm, đường đi rẽ ra ngoài khơi, vồng lên khỏi mặt nước qua khỏi chót đuôi rồi cắm xuống. */
const BRINK = 5
const brink = spot(BRINK)
const plunge = curve([[brink.x, brink.y, brink.z], [-2.2, 0, -11.2], [0.1, 0.95, -12], [2.5, 1.35, -12.9], [4.8, 0.55, -13.8], [6.6, -1.6, -14.9], [8, -5, -16.5], [9.4, -9, -18.6]])
const plungeLength = plunge.getLength()
/** Vừa lặn vừa trườn tới chừng này; trồi lên thì từ phía sau trườn tới. */
const GLIDE = 9

export const breathAt = (time: number) => 0.5 - 0.5 * cos((time * 2 * PI) / 4.6)

/** Đầu xuống trước, đuôi theo sau chậm hơn bao nhiêu phần. */
const LAG = 1.5
/** Cả con lặn sâu chừng này là nước che hết. */
const DEEP = 6
/** Đã rời mỏm cát bao nhiêu phần khi lặn tới `under`. */
export const adrift = (under: number, side: 1 | -1) => smooth(0, side > 0 ? 0.4 : 0.55, under)

/**
 * Chỗ của quãng `s` quanh đảo. `wake`: cổ dựng tới đâu; `under`: lặn tới đâu, 1 là khuất; `side`: 1 là đang lặn xuống, -1 là đang trồi lên.
 */
export function around(s: number, wake: number, under: number, side: 1 | -1, time: number, out: Point) {
  onWhole(s, wake, under, side, time, out)
  out.x = spread(out.x)
  out.z = spread(out.z)
}
/** Như trên, quanh đảo còn nguyên. */
function onWhole(s: number, wake: number, under: number, side: 1 | -1, time: number, out: Point) {
  asleep(s, out)
  const breath = breathAt(time)
  if (s < 9) out.y += 0.055 * breath * smooth(9, 5, s) * smooth(0.6, 3, s) * (1 - wake)
  if (wake > 0 && s < LIFT) {
    rear.getPointAt(min(1, max(0, mix(last, near, max(-0.2, s) / LIFT))), v)
    const w = wake * smooth(LIFT, LIFT - 1.2, s)
    const sway = wake * smooth(3, 0, s)
    out.x = mix(out.x, v.x + 0.1 * sway * sin(time * 0.9), w)
    out.y = mix(out.y, v.y + 0.07 * sway * sin(time * 1.3), w)
    out.z = mix(out.z, v.z, w)
  }
  if (under === 0) return
  const off = adrift(under, side)
  const [x, y, z] = [out.x, out.y, out.z]
  const gone = (BRINK - s) * SIZE + side * GLIDE * under * under
  if (gone > 0) {
    plunge.getPointAt(min(1, gone / plungeLength), v)
    // Dài hơn đường thì đi thẳng tiếp xuống.
    const more = max(0, gone - plungeLength)
    Object.assign(out, { x: v.x + 0.4 * more, y: v.y - 0.8 * more, z: v.z - 0.4 * more })
  } else asleep(BRINK - gone / SIZE, out)
  out.x = mix(x, out.x, off)
  out.y = mix(y, out.y, off) + 1.1 * off * (1 - off) * 4 * smooth(BRINK + 1, 1, s)
  out.z = mix(z, out.z, off)
  const turn = min(1, max(0, side > 0 ? s / LENGTH : 1 - s / LENGTH))
  const deep = DEEP * smooth(0, 1, under ** 1.6 * (1 + LAG) - LAG * turn)
  // Còn trên cát thì chưa chìm: ra tới nước mới xuống.
  out.y -= deep * (s < 8 && off < 1 ? mix(smooth(0.1, 1.3, shore(out.x, out.z)), 1, off ** 3) : 1)
}
