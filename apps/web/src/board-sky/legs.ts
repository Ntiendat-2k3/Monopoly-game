import { BufferAttribute, type BufferGeometry } from 'three'
import { LEG } from '../board-v2/dragonShape'

/* Rồng dưới biển có cặp chân sau nhỏ riêng. Rồng trên trời thì bốn chân cùng một dáng: bỏ cặp đó, chép hai tay đặt lùi về nửa thân, to hơn một chút. */
export const FORE = 3.1,
  HIND = 13.2
const GROW = 1.16
/** Chép tay thành chân sau, đánh dấu bằng `aTrait.w = 1`. `lite` là danh sách tam giác rút gọn: cũng được thêm chân. */
export function fourLegs(g: BufferGeometry, lite: number[]) {
  const trait = g.attributes.aTrait!
  let n = 0
  while (n < trait.count && !(trait.getZ(n) > 0.55 && trait.getZ(n) < 0.7)) n++
  let first = 0
  while (trait.getZ(first) < 0.25) first++
  for (const name of Object.keys(g.attributes)) {
    const old = g.attributes[name]!,
      k = old.itemSize,
      a = new Float32Array((n + n - first) * k)
    a.set((old.array as Float32Array).subarray(0, n * k))
    a.set((old.array as Float32Array).subarray(first * k, n * k), n * k)
    for (let i = n; i < n + n - first; i++) {
      if (name === 'aTrait') a[i * 4 + 3] = 1
      if (name === 'position') {
        const e = Math.sign(a[i * 3 + 2]!)
        a[i * 3] = HIND + (a[i * 3]! - FORE) * GROW
        a[i * 3 + 1] = 0.03 + (a[i * 3 + 1]! - 0.03) * GROW
        a[i * 3 + 2] = e * 0.3 + (a[i * 3 + 2]! - e * 0.24) * GROW
      }
    }
    g.setAttribute(name, new BufferAttribute(a, k))
  }
  const more = (list: ArrayLike<number>) => {
    const out = Array.from(list)
    for (let i = 0; i < list.length; i += 3)
      if (list[i]! >= first && list[i + 1]! >= first && list[i + 2]! >= first)
        out.push(list[i]! + n - first, list[i + 1]! + n - first, list[i + 2]! + n - first)
    return out
  }
  const whole: number[] = []
  const { array } = g.index!
  for (let i = 0; i < array.length; i += 3) if (array[i]! < n && array[i + 1]! < n && array[i + 2]! < n) whole.push(array[i]!, array[i + 1]!, array[i + 2]!)
  g.setIndex(more(whole))
  return more(lite)
}
const swap = (code: string, pairs: readonly (readonly [string, string])[]) =>
  pairs.reduce((c, [a, b]) => {
    if (!c.includes(a)) throw new Error('chân: ' + a)
    return c.replaceAll(a, b)
  }, code)
/** Chân bám đúng quãng thân của nó, duỗi về sau; lúc nằm thì xòe sang hai bên. */
export const legs = (s: { vertexShader: string; fragmentShader: string }) => {
  s.vertexShader = swap(s.vertexShader, [
    [`if (aTrait.z > 0.25) return hind() ? ${LEG.s.toFixed(3)} : 3.100;`, `if (aTrait.z > 0.25) return aTrait.w > 0.5 ? ${HIND.toFixed(2)} : 3.100;`],
    ['float a = hind() ? uLegSwing : uReach * (aTrait.z > 0.75 ? 1.0 : 0.82)', 'float a = (aTrait.w > 0.5 ? uHind : uReach) * (aTrait.z > 0.75 ? 1.0 : 0.82)'],
    [
      `vec2 shoulder = vec2(hind() ? ${LEG.s.toFixed(3)} : 3.100, 0.03); p.xy = shoulder + reach(p.xy - shoulder); if (hind()) p.yz = splay(p.yz);`,
      `vec2 shoulder = vec2(aTrait.w > 0.5 ? ${HIND.toFixed(2)} : 3.100, 0.03); p.xy = shoulder + reach(p.xy - shoulder); vec2 hip = vec2(0.03, aTrait.z > 0.75 ? 0.24 : -0.24); vec2 leg = p.yz - hip; float tuck = aTrait.w > 0.5 ? (aTrait.z > 0.75 ? uTuck.z : uTuck.w) : (aTrait.z > 0.75 ? uTuck.x : uTuck.y); leg.y -= sign(hip.y) * tuck * clamp(leg.y * sign(hip.y), 0.0, 0.85); p.yz = hip + straddle(leg);`,
    ],
    ['if (hind()) { float e = aTrait.z < 0.62 ? 1.0 : -1.0, a = e > 0.0 ? uLegOut : -uLegFar, c = cos(a), s = sin(a); n.yz = vec2(c * n.y - s * n.z, s * n.y + c * n.z); }', 'n.yz = straddle(n.yz);'],
    [
      'vec3 bend(vec3 p) {',
      'uniform vec4 uSplay, uTuck;\nvec2 straddle(vec2 q) { vec2 o = aTrait.w > 0.5 ? uSplay.zw : uSplay.xy; float a = aTrait.z > 0.75 ? -o.x : o.y, c = cos(a), s = sin(a); return vec2(c * q.x - s * q.y, s * q.x + c * q.y); }\nvec3 bend(vec3 p) {',
    ],
    ['vec2 reach(vec2 q) {', 'uniform float uHind;\nvec2 reach(vec2 q) {'],
  ])
  s.fragmentShader = swap(s.fragmentShader, [[`(vTrait.z > 0.55 && vTrait.z < 0.7 ? ${LEG.s.toFixed(3)} : 3.100)`, `(vTrait.w > 0.5 ? ${HIND.toFixed(2)} : 3.100)`]])
}
