import { rayTo } from '../board-v2/shore'

/*
 * Hình đảo sau khi bốn góc vỡ: không còn là hình vuông mà thành bốn doi đất lượn, giữa hai doi là khe vỡ. Mọi thứ tính theo góc nhìn từ
 * tâm đảo nên mặt đất, vách đá, dây leo, thác dùng chung một đường bờ.
 */
const { sin, cos, abs, min, max, hypot, atan2 } = Math
/** Hàng ô thẳng dừng ở 4,5; vách vỡ đứng ngay sau đó. */
export const CUT_AT = 4.62
/** Ô góc trôi ra xa bao nhiêu theo mỗi trục. */
export const DRIFT = 1.95
/** Gờ đá giữa khe: suối chảy trên đó ra tới đây thì đổ xuống. */
export const LIP = 5.55
export const CORNERS = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const
const ease = (a: number, b: number, x: number) => {
  const t = min(1, max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Doi đất vươn ra tới đâu nếu không tính khe vỡ: bờ cũ cộng vịnh và mũi. */
const outer = (a: number) => rayTo(a, 0) + 0.22 + 0.3 * sin(a * 5 + 0.7) + 0.2 * sin(a * 9 + 2.1) + 0.09 * sin(a * 21)
/** Khe vỡ: vách chạy thẳng cạnh hàng ô rồi doi đất thon dần khi ra ngoài. */
function split(a: number) {
  const c = abs(cos(a)),
    s = abs(sin(a)),
    long = max(c, s),
    t = min(c, s) / long,
    wall = CUT_AT + 0.05 * sin(a * 47) + 0.035 * sin(a * 83 + 1)
  const far = t > wall / 6.15 ? wall / t : (wall + 0.55 * 6.15 + 0.12 * sin(a * 33)) / (t + 0.55)
  return far / long
}
const known = new Map<number, number>()
/** Vách vỡ, chưa kể gờ đá. */
export function wallAt(a: number) {
  let r = known.get(a)
  if (r === undefined) {
    const p = outer(a),
      q = split(a),
      k = 0.7,
      h = max(k - abs(p - q), 0)
    r = min(p, q) - (h * h) / (4 * k)
    known.set(a, r)
  }
  return r
}
/** Gờ đá của suối là lưới riêng (`brook.ts`), không tính vào đường bờ. */
export const shoreAt = wallAt
/** 1 ở mũi doi đất, 0 ở vách vỡ. */
const beach = (a: number) => {
  const r = shoreAt(a)
  return ease(6.5, 7.3, r * max(abs(cos(a)), abs(sin(a))))
}
/** Còn cách mép đảo mới bao xa: âm là trên đất. */
export const edge = (x: number, z: number) => hypot(x, z) - shoreAt(atan2(z, x))
export function soil(x: number, z: number) {
  // Trong khe vỡ đất sụt xuống, chừa chỗ cho lòng suối.
  if (max(abs(x), abs(z)) < 6.27) return -0.012 - 0.7 * ease(4.5, 4.64, min(abs(x), abs(z)))
  return 0.03 * sin(x * 2.3) * cos(z * 2.7) - 0.26 * ease(-0.75, 0, edge(x, z)) * beach(atan2(z, x))
}
export const inGap = (x: number, z: number) => min(abs(x), abs(z)) > 4.3 && max(abs(x), abs(z)) < 9
